# NEC 2023 Daily Electrical Exam Prep

Mobile-first practice for the 2023 National Electrical Code (NFPA 70-2023). The bank holds **177 verified 2023 NEC questions**. Each set is **14 code questions and 1 math question**. A wrong answer goes into the Missed Pile and keeps coming back until you answer it correctly. Every miss shows the **2023 NEC code book citation** (chapter, article, and section or table), a lookup tip, and a plain-English explanation.

**Wire Lab** is a second tab. Two ElectroSim-style workbench jobs sit up front: **3-Way Switch + Light + Constant-Hot Outlet**, and **200A Service + SE-Rated ATS**. Tap visible lugs to draw real routed wires, snap PVC, then hit **SIMULATE** to watch the bulb, outlet tester, or ATS transfer. The classic random-5 lab (400A, gauges, grounding, and the original ATS/3-way jobs) stays available and is marked for later workbench upgrades.

Live app: https://johnpatcon76325-bit.github.io/NEC-2023-Exam-prep/

Progress (missed pile, mastered set, streak, history, accuracy) is stored in `localStorage` on this device. After the first load, a service worker keeps the app available offline.

This is a study aid. It does not reproduce the NEC. Check every citation in your own NFPA 70-2023 book.

## Scripts

```bash
npm install
npm test
npm run dev
npm run build
```

GitHub Pages builds with `GITHUB_PAGES=true npm run build` so asset URLs use the `/NEC-2023-Exam-prep/` base path. A local build leaves `base` at `/`.

## Practice rules

- A set is always 15 unique questions: 1 math + 14 code.
- Missed questions are drawn first. If any missed question is math, it fills the single math slot. Code slots fill from missed code, then unseen questions, then mastered review only after the unseen bank is used up.
- A correct answer moves that question from the missed pile to mastered.
- A wrong answer shows the correct choice, the 2023 NEC chapter / article / section or table, a lookup tip for the paper code book, and a plain-English explanation. Math misses include the formula and the worked steps.
