# Shadow Market UX & System Improvements

## Goal
Implement a fully responsive, highly interactive UX with robust validation and prepare the frontend for real Daraja M-Pesa backend integration.

## Tasks
- [ ] Task 1: Add media queries in `src/style.css` to collapse `.app-container` into a single column on screens `< 1024px` -> Verify: Run `npm run dev` and resize browser window to mobile width.
- [ ] Task 2: Implement a Toast Notification system in `src/main.js` for cart additions/removals -> Verify: Click "Initialize Order" and see a toast appear on screen.
- [ ] Task 3: Add regex validation for Kenyan phone numbers (`^254[17]\d{8}$`) in `src/main.js` -> Verify: Enter "123" in checkout, expect specific validation error; enter "254712345678", expect success.
- [ ] Task 4: Enhance button feedback with CSS `transform: scale()` and visual loading states during checkout -> Verify: Click "Confirm Transaction" and observe spinner/loading styling.
- [ ] Task 5: Add ARIA roles and labels to interactive elements in `index.html` (e.g., `aria-live="polite"` for cart) -> Verify: Use a screen reader or inspect elements in dev tools to confirm tags.
- [ ] Task 6: Set up an Express.js server foundation in a new `server/` directory for Daraja API -> Verify: Run `node server/index.js` and get a 200 OK from `/health`.

## Done When
- [ ] Mobile users can navigate the store and cart without horizontal scrolling.
- [ ] Visual feedback (toasts, button states) is provided for all user actions.
- [ ] Phone numbers are strictly validated before initiating STK pushes.
- [ ] A backend structure is prepared for real M-Pesa integration.
