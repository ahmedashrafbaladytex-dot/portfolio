# مخطط التطريز اليومي – التصميم

**Status:** direction approved in chat 2026-12-25 ("go ahead, with review and improvement"). The existing `orders-system` is not in use; Supabase replaces it.

**Why:** deliver on time while losing fewer machine hours to thread changes. **For:** the floor supervisor, each morning, in Arabic.

## Behaviour
- One page: each active machine's jobs in order, start/finish, colour changes, late or tight orders.
- Goals in strict order: (1) least lateness, urgent weighted higher; (2) urgent jobs finish early; (3) fewest colour changes; (4) everything finishes early.
- Excluded, listed with a reason: material not ready, motif larger than every usable machine, missing SKU data, nothing left to produce, impossible pin.
- The supervisor can pin an order to a machine, and optionally to the front of its queue in a given order.
- TBD values are stored as NULL and editable. Sample rows carry `is_sample`; any plan touching one shows a warning.

## Interpretations to confirm with the supervisor
- `stitch_min_per_batch` = minutes for one machine run. One motif per ordered unit.
- Usable heads = ceil(heads / ceil(motif width / head spacing)): 6 / 3 / 2 for up to 40 / 80 / 100 cm.
- `color_code` stands for thread colour; a change costs the machine's changeover minutes. The first job is free.
- Finish by the end of the due day. Friday off (`DAYS_OFF`). Shift minutes exclude breaks, so clock times are approximate.

## Approaches
1. **Python service + OR-Tools, Supabase behind it, plain HTML page (chosen).** Matches the brief; one dependency.
2. Extend the Node `orders-system`: needs Python for the solver anyway, and its items are free text.
3. Solver inside Supabase Edge Functions: OR-Tools does not run there.

## Not in this phase
WhatsApp intake, light-fabric / export / minimum-colour-batch rules (still TBD), sewing and packing time, deleting `orders-system`.

## Revision (2026-12-25): bed sets only
- An order counts sets. A model lists its embroidered `pieces`; each piece is a job, and a set with one impossible piece is excluded whole. Colour belongs to the order.
- `pieces` NULL = not recorded yet; `[]` = no embroidery. A piece is a `band` (continuous across its width) or a `motif` (one per piece).
- Machines come from the owner-confirmed `factory.md` (Feiya 12 heads at 40 cm and 12 at 60 cm), replacing the 6-head entry of the first brief. Owner confirmed Feiya on 2026-12-25.
- Karoh and Zahr use the dimensions in their 5-piece production files (2026-12-16). Each long-pillow end is counted separately; how it is loaded, and all run times, are still open.
- This replaces the per-SKU motif columns, the towel SKU and the head rule above. Photos live on the server's disk, keyed by model code.

## Revision (2026-12-25): the real floor
- Ten Feiyas: 4 x 12-head at 40 cm, 3 x 6-head at 40 cm, 3 x 12-head at 60 cm (every other head for motifs up to 120 x 120). Three 8-hour shifts, 1440 minutes a day; a night shift counts toward the day it started. The 6-head frame depth is assumed to be 75 cm like the 12-head.
- Only the first needle column is changed with the machine stopped. A job costs a change only if its first thread is not among the previous job's threads.
- Run time is entered, or estimated as stitches / effective speed. 10 min per change and 650 stitches/min are our estimates, so those machines are flagged `is_sample`.
- A long pillow is sewn lengthwise, one per head, each end hooped separately: 45 cm lies across the head. Karoh's full-width strip therefore fits only the 60 cm machines, unlike its spec sheet. **Owner to confirm.**
- An order's piece is not split across machines yet.
