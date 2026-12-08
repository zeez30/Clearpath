"""Generate controlled known-content fixtures without importing Clearpath."""
import json
import textwrap
from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "fixtures"
WORD = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def package_word(blocks, destination):
    xml = []
    for kind, text in blocks:
        if kind == "table":
            cells = "".join(f"<w:tc><w:p><w:r><w:t>{escape(cell)}</w:t></w:r></w:p></w:tc>" for cell in text.split(" | "))
            xml.append(f"<w:tbl><w:tr>{cells}</w:tr></w:tbl>")
        else:
            style = {"heading": "Heading1", "list": "ListBullet"}.get(kind)
            props = f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>' if style else ""
            xml.append(f"<w:p>{props}<w:r><w:t>{escape(text)}</w:t></w:r></w:p>")
    doc = f'<w:document xmlns:w="{WORD}"><w:body>{"".join(xml)}</w:body></w:document>'
    with ZipFile(ROOT.parent / "fixtures/fictional-brief.docx") as template, ZipFile(destination, "w") as archive:
        for name in template.namelist():
            info = ZipInfo(name)
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, doc.encode() if name == "word/document.xml" else template.read(name))


def package_pdf(blocks, destination, layout="single"):
    def draw(text, size, x, y):
        text = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        return f"BT /F1 {size} Tf {x} {y} Td ({text}) Tj ET\n".encode("ascii")

    streams = []
    stream = b""
    y = 750
    if layout == "columns":
        for index, (kind, text) in enumerate(blocks):
            x = 56 if index < 3 else 320
            y = 750 - (index % 3) * 35
            stream += draw(text, 16 if kind == "heading" else 11, x, y)
    elif layout == "image":
        stream = b"q 400 0 0 500 55 130 cm BI /W 2 /H 2 /BPC 8 /CS /G ID \xff\x00\x00\xff EI Q\n"
    else:
        for kind, text in blocks:
            lines = textwrap.wrap(("- " if kind == "list" else "") + text, width=88)
            if y - 14 * len(lines) < 52:
                streams.append(stream)
                stream, y = b"", 750
            for line in lines:
                stream += draw(line, 16 if kind == "heading" else 11, 55, y)
                y -= 14
            y -= 16
    streams.append(stream)
    pages = [4 + index * 2 for index in range(len(streams))]
    kids = " ".join(f"{page} 0 R" for page in pages)
    objects = [b"<< /Type /Catalog /Pages 2 0 R >>",
               f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode(),
               b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    for page, data in zip(pages, streams):
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {page + 1} 0 R >>".encode())
        objects.append(f"<< /Length {len(data)} >>\nstream\n".encode() + data + b"endstream")
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = []
    for index, obj in enumerate(objects, 1):
        offsets.append(len(pdf))
        pdf += f"{index} 0 obj\n".encode() + obj + b"\nendobj\n"
    start = len(pdf)
    pdf += f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode()
    for offset in offsets:
        pdf += f"{offset:010d} 00000 n \n".encode()
    pdf += f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode()
    destination.write_bytes(pdf)


def package_text(blocks, destination):
    blocks = [(kind, textwrap.fill(text, width=68) if kind == 'paragraph' and destination.stem == 'wrapped' else text)
              for kind, text in blocks]
    destination.write_text("\n\n".join(("- " if kind == "list" else "") + text for kind, text in blocks) + "\n", encoding="utf-8", newline="\n")


def generate():
    OUT.mkdir(exist_ok=True)
    H, P, L = "heading", "paragraph", "list"
    ordinary = {
        "notice": [(H, "DEPOT NOTICE"), (P, "The east gate will remain open during the repair."),
                   (H, "Collections"), (P, "Collect issued equipment from the side desk.")],
        "checklist": [(H, "CHECKLIST"), (L, "Count all protective jackets"), (L, "Sign the green register"),
                      (L, "Return the cabinet key"), (P, "The supervisor will review the completed register.")],
        "wrapped": [(H, "SERVICE UPDATE"), (P, "The workshop is moving to the west yard and the gate code will be available from the supervisor before each shift. Keep the delivery entrance clear during the transfer."),
                    (P, "Drivers can collect a revised site map at the reception desk.")],
        "unstructured": [(P, "Water levels fell steadily overnight."), (P, "A second reading is expected tomorrow."),
                         (P, "The new sensor is ready.")],
    }
    special = {
        "txt": ("unicode", [(H, "RÉSUMÉ"), (P, "Les élèves apportent leur matériel."), (L, "Réserver une salle"), (P, "La réunion commence à midi.")]),
        "docx": ("table", [(H, "STOCK REGISTER"), ("table", "Crate A | Twelve filters"), ("table", "Crate B | Nine valves"),
                           (P, "Check the seals before signing for the shipment.")]),
        "pdf": ("columns", [(H, "LEFT COLUMN"), (P, "Collect the blue form."), (P, "Take it to the counter."),
                            (H, "RIGHT COLUMN"), (P, "Collect the red envelope."), (P, "Place it on the shelf.")]),
    }
    manifest = []
    formats = {"txt": package_text, "docx": package_word, "pdf": package_pdf}
    for extension, writer in formats.items():
        for name, blocks in [*ordinary.items(), special[extension]]:
            file = f"{name}.{extension}"
            if name == "columns":
                writer(blocks, OUT / file, "columns")
            else:
                writer(blocks, OUT / file)
            manifest.append(dict(file=file, reference=[dict(kind=k, text=t) for k, t in blocks]))
    package_pdf([], OUT / "image-only.pdf", "image")
    (OUT / "malformed.docx").write_bytes(b"Not a Word package")
    manifest.extend([dict(file="image-only.pdf", expectedError="no extractable text"),
                     dict(file="malformed.docx", expectedError="zip")])
    (OUT / "reference.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")

    sentence = "The supervisor must submit the inventory by 8 March. Inspect every crate and record its label."
    words = sentence.split()
    for size in (1000, 5000, 20000):
        text = (words * (size // len(words) + 1))[:size]
        blocks = [(P, " ".join(text[i:i+80])) for i in range(0, size, 80)]
        for extension, writer in formats.items():
            writer(blocks, OUT / f"performance-{size}.{extension}")


if __name__ == "__main__":
    generate()
