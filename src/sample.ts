import { fromPlainText } from './core/document.ts';

const sampleTitle = 'Community Arts Workshop Information Pack';

const sampleText = `This is a fictional sample for trying Clearpath. The workshop, venue and booking details are invented.

About the workshop

Join us at Rowan Yard Community Studio on Saturday 22 May 2027 for a day of printmaking and collage. We will make small prints inspired by the plants, signs and buildings we pass on familiar streets. You can take your work home or leave a print for a temporary display in the studio window, if you would like to share it.

You do not need any experience. Two local artists will show a few simple ways to make an image, then give you time to try them at your own pace. The day is designed around short demonstrations and longer stretches of quiet making, with space to step away if the room gets busy. You can work on one image all afternoon or try several ideas. Both approaches are welcome, and you will not be asked to show your work to the group.

Booking your place

The registration deadline is 17 May 2027 at 6 pm. To reserve a place, you must complete the workshop booking form. Places are only available to people aged 16 or over. There are 18 places and no charge to attend. If the workshop is full, the booking page will offer a waiting list. If your plans change, please let the studio team know so they can offer the place to someone else.

When you book, you can tell the team about anything that would make the day easier for you. For example, you might prefer a seat near the door, a table with more room to move around, or printed instructions to look at during the demonstrations. You can also talk to a host when you arrive. There is a quiet room along the corridor where you can take a break at any point in the day.

Schedule

- 9:45 am to 10:15 am: Arrive, check in and have a cup of tea.
- 10:15 am to 11:00 am: Welcome, studio safety and a short printmaking demonstration.
- 11:00 am to 12:30 pm: Try the printing materials and start an image.
- 12:30 pm to 1:15 pm: Lunch in the courtyard or the downstairs meeting room.
- 1:15 pm to 2:45 pm: Open making time, with an optional collage demonstration at 1:30 pm.
- 2:45 pm to 3:30 pm: Dry prints, clear tables and take work home.

The collage demonstration is optional. If you prefer to keep working on your print, you can stay at your table. The open studio after the workshop requires no booking. Feel free to look around for a few minutes or head home as soon as the workshop ends.

Studio rules

Everyone must check in with a host before using the studio. Access to the printing table is conditional on attending the safety demonstration. You must wear closed-toe shoes in the studio because there are heavy tools and wet surfaces near the tables. Ask a host to help if you arrive after the demonstration and would like to print.

Water-based inks are provided and everything is washable, though some colours can leave marks on clothing. Please keep food and drinks in the courtyard or meeting room so the work surfaces stay clear. At the end of the session, you must return shared tools to the marked trays. There will be a drying rack near the exit, and a host can help you pack work that is still damp.

What to bring

- Closed-toe shoes to wear in the studio.
- A packed lunch or money for the cafe across the street.
- A water bottle with a lid.
- An apron or an old shirt if you have one.
- A folder or clean carrier bag to take your prints home.
- A photo or sketch for inspiration, if you would like to use one.

The studio supplies paper, ink, rollers and collage materials, so there is no need to buy an art kit. If you prefer, you can order a sandwich when you book. Lunch orders are accepted until noon on 19 May. The cafe also sells food on the day, but it can get busy around midday.

Getting here and access

The entrance is through the green courtyard gate on Mill Lane. Look for the wooden sign beside the gate rather than the front doors on the main road. The courtyard entrance is step-free, and an accessible toilet is just past the studio door. The lane is narrow, so if you are being dropped off, ask your driver to stop by the public library and follow the level pavement around the corner.

The nearest bus stop is Library Square, about a five-minute walk from the studio. There are bike stands just inside the courtyard. Street parking is limited, especially on Saturday mornings. If you are unsure where to go when you arrive, wait near the courtyard gate and a host will show you where to check in.`;

export function getWorkshopSample() {
  return fromPlainText(sampleTitle, sampleText, 'demo');
}
