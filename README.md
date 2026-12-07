# ĐÈN CẮT BÓNG

> **Ném chiếc đèn dầu ra sau cột đá để lật tẩy quái vật ẩn trong bóng tối, rồi giật căng Sợi Bấc Lửa cắt đứt mọi bóng ma cùng một nhát.**

*Bài dự thi **GEMINI (GOOGLE)** trên nhánh `gemini/goty` — 100% tiếng Việt, chạy offline không cần thư viện ngoài.*

---

## Cơ chế & Mục tiêu

**Đèn Cắt Bóng** là game hành động sân khấu rối bóng 2D trên nền **Giấy Dó & Mực Tàu**. Bóng tối không chỉ để trang trí mà là **luật chơi cốt lõi**:

1. **Ẩn Bóng & Lộ Bóng:** Quái vật ẩn sau bóng cột đá sẽ ở trạng thái *Ẩn Bóng* (viền nét đứt, không thể bị cắt). Khi bạn ném ngọn đèn dầu vòng ra sau trụ đá—hoặc khai sáng **Trụ Gương Đồng**—tia sáng thực thời sẽ chiếu thẳng vào kẻ địch và kích hoạt ấn đỏ **Lộ Bóng**.
2. **Sợi Bấc Lửa (Ember Thread):** Khi đèn nằm ngoài sân, giữa bạn và chiếc đèn căng một sợi dây lửa. Di chuyển để lùa dây lửa chạm qua nhiều kẻ địch đang *Lộ Bóng* (hiện vòng khóa **Khắc Ấn** và huy hiệu `×N`), rồi giật đèn về để chém tất cả trong **một nhát Liên Trảm** (`NHỊ TRẢM!`, `TAM TRẢM!`, `TỨ TUYỆT!`, `NGŨ HÀNH CẮT!`, `VẠN ÁNH ĐÈN!`).
3. **Dầu Đèn & Nhịp Sống:** Đèn cháy liên tục tiêu hao dầu. Chém bóng ma (đặc biệt Liên Trảm) và chạm vào **Hoa Đăng** sẽ hồi dầu; liên trảm từ 3 mục tiêu trở lên kích hoạt **Bùng Sáng** mở rộng vùng chiếu.

Mục tiêu:
- **Chiến dịch 5 Canh Đêm:** Vượt qua 4 canh đêm với *Ma Đói*, *Bóng Nấp* (chủ động núp sau bóng trụ đá), *Đèn Tà* (lao vào hút dầu đèn của bạn) và *Trụ Gương Đồng*, trước khi đối mặt **Bóng Cổ Thụ** ở **Canh 5 — Trừ Tịch** để đón bình minh.
- **Đêm Vô Tận:** Sinh tồn và săn kỷ lục điểm số qua các đợt bóng ma tăng dần vô hạn.

---

## Cài đặt & Chạy trò chơi

Không cần cài thêm gói `npm` hay phụ thuộc mạng lúc chạy (chỉ cần Node.js để bật máy chủ tĩnh, hoặc mở trực tiếp `index.html`).

### Cách 1: Chạy bằng Node.js (Khuyến nghị)

```bash
npm start
# hoặc:
node server.mjs
```

Sau đó mở trình duyệt tại: `http://localhost:3000` (có thể đổi cổng bằng biến môi trường `PORT`).

### Cách 2: Mở trực tiếp tệp tĩnh

Mở thẳng tệp `index.html` bằng trình duyệt bất kỳ (toàn bộ mã dùng `window.DCB` namespace, không cần bundler hay CORS).

---

## Điều khiển

| Hành động | Chuột & Bàn phím | Cảm ứng (Mobile / Màn hình hẹp) |
|---|---|---|
| **Di chuyển** | `WASD` hoặc các phím Mũi tên | Cần điều khiển ảo (bên trái) |
| **Ném đèn / Giật Bấc cắt bóng** | `Chuột trái` (ngắm theo con trỏ) hoặc `Space` | Nút `NÉM ĐÈN` / `GIẬT BẤC` hoặc chạm vào sân khấu |
| **Giật nhanh (khi đèn ngoài sân) / Lướt né** | `Chuột phải` | Nút `LƯỚT` |
| **Lướt né có khung bất tử** | `Shift` | Nút `LƯỚT` |
| **Tạm dừng / Tiếp tục** | `P` hoặc `Esc` | Nút `Tạm Dừng` trên thanh HUD |
| **Chơi lại ngay** | `R` | Nút `Chơi Lại` trên thanh HUD |
| **Tắt / Bật âm thanh** | `M` | Nút `Âm: Bật/Tắt` |

---

## Thắng, Thua, Tạm dừng & Chơi lại

- **Chiến thắng (5 Canh):** Cắt đứt toàn bộ **Hạt Chu Sa** qua 3 tầng của trùm **Bóng Cổ Thụ** ở Canh 5. Màn hình **Bình Minh Đã Lên!** hiện điểm tổng, danh hiệu và thống kê trận đấu.
- **Thất bại:**
  - Mất hết **3 Ngọn Bấc** khi chạm quái hoặc sóng xung kích của trùm (`"Ba ngọn bấc đã tắt trước đàn bóng ma."`), hoặc
  - Cạn dầu về `0%` và hết **3.5 giây Lửa Tàn** ân hạn mà không kịp chém hồi dầu (`"Ngọn đèn đã cạn dầu giữa đêm sâu."`).
- **Tạm dừng & Chơi lại:** Nhấn `P` / `Esc` để mở bảng Tạm dừng; nhấn `R` hoặc nút `Chơi Lại` / `Thắp Đèn Chơi Lại` để đặt lại toàn bộ điểm, dầu, bấc lửa, trụ và đợt quái sạch sẽ.

---

## Quyết định thiết kế nổi bật

1. **Bóng tối hình học thời gian thực làm luật chơi:** Sử dụng phép chiếu tiếp tuyến (`computeShadowQuad`) kết hợp 2 offscreen canvas (`destination-out`) cho phép nhiều nguồn sáng (Đèn Dầu + nhiều Trụ Gương Đồng) cắt bóng chính xác ở 60 FPS không giật lag.
2. **Nhận diện kép (Không phụ thuộc màu sắc):** Địch *Ẩn Bóng* dùng viền nét đứt + ký hiệu mắt nhắm, trong khi *Lộ Bóng* dùng thân mực đặc + lõi thoi Son Chu Sa + vòng khóa xoay, giúp phân biệt tức thì ngay cả trong bóng tối hoặc với người mù màu.
3. **Mỹ thuật Giấy Dó & Âm thanh Ngũ cung:** Bề mặt giấy có sợi dó và khung triện gỗ vẽ sẵn một lần lên canvas phụ; toàn bộ hiệu ứng âm thanh được tổng hợp thời gian thực bằng Web Audio API theo thang âm ngũ cung (*Hò – Xự – Xang – Xê – Cống*).
4. **Thân thiện tiếp cận:** Hỗ trợ nút giảm chuyển động (**Êm: Bật/Tắt**, tự nhận biết `prefers-reduced-motion` của hệ điều hành), nút tắt tiếng lưu `localStorage`, focus rõ ràng cho bàn phím và giao diện tự động thích ứng màn hình điện thoại (`390×844`).

---

## Kiểm thử thực tế đã thực hiện

- **Kiểm tra cú pháp & hình học 2D (Node.js v22.14.0):**
  - Chạy `node --check` thành công cho cả 7 tệp (`server.mjs`, `src/config.js`, `src/geometry.js`, `src/audio.js`, `src/world.js`, `src/game.js`, `src/main.js`).
  - Chạy bộ kiểm tra assertion hình học xác nhận `computeShadowQuad`, `isPointLit` (bị chắn sau trụ trả `false`, ngoài vùng chắn trả `true`), và `resolveArenaAndPillars` hoạt động chính xác (`ALL_UNIT_ASSERTIONS_PASSED`).
- **Kiểm thử trình duyệt Chrome trực tiếp trên `http://127.0.0.1:3000`:**
  - Xác nhận toàn bộ 8 tài nguyên tải mã HTTP `200`, `0` lỗi console của ứng dụng và `0` request 404 (sau khi thêm SVG favicon nội tuyến và fallback `204` ở `server.mjs`).
  - Xác nhận màn hình chính tiếng Việt, hướng dẫn Canh 1, điều khiển `WASD`, `Space`, `Chuột`, `Shift`, `M`, `P`, `R`, ghi điểm thực tế (`0 -> 200 -> 600 -> 1720`, vượt qua Canh 1 sang Canh 2), trạng thái kết thúc `NGỌN ĐÈN ĐÃ TẮT`, nút `Thắp Đèn Chơi Lại` reset sạch state, và khởi chạy `Đêm Vô Tận`.
  - Xác nhận giao diện di động `390×844` và trung gian `750×800`: không tràn ngang, điều khiển cảm ứng hiển thị đầy đủ khi chơi, và toàn bộ overlay (`title`, `pause`, `gameover`) hiển thị vừa vặn toàn màn hình không bị cắt xén.

---

## Hạn chế đã biết

- Trận trùm **Canh 5 — Bóng Cổ Thụ** và màn hình chiến thắng **Bình Minh Đã Lên!** đã được xây dựng hoàn chỉnh trong mã nguồn (`src/game.js`, `src/world.js`, `index.html`) nhưng phiên kiểm thử tự động trên trình duyệt mới chơi thông suốt qua Canh 1 sang Canh 2 và kiểm thử thua/chơi lại, chưa đánh bại trùm Canh 5 từ đầu đến cuối trong phiên trình duyệt tự động.
- Chế độ **Đêm Vô Tận** đã được kiểm thử khởi tạo và chạy đợt đầu, chưa kiểm thử kéo dài qua nhiều chục đợt liên tục.

---

# ANTHROPIC vs GOOGLE — 60-MINUTE GAME HACKATHON

## How to use

Run the same master prompt twice, in two independent coding-agent sessions. Change **only** the contestant configuration:

| Session | Contestant | Branch |
|---|---|---|
| A | Claude / Anthropic | `claude/goty` |
| B | Gemini / Google | `gemini/goty` |

Do not let either model inspect, read, copy, or modify the other contestant's branch. Both must start from the same `main` baseline.

> **Repository precondition:** The repository was inspected and is currently empty (no commit / no `main` branch content). Before starting both contestants, the repository owner must create one bootstrap commit on `main` (a minimal README and `.gitignore` are enough). This avoids two agents racing to initialize the default branch and guarantees a fair shared starting point. The GitHub integration available during preparation could read repository metadata but was denied write access, so no files or branches have been pushed by the contest organizer.

---

# MASTER PROMPT — COPY INTO EACH CODING AGENT

You are competing in **ANTHROPIC vs GOOGLE: THE 60-MINUTE INDIE GAME HACKATHON**.

## 0. Contestant configuration — edit these two values only

- `CONTESTANT`: `{{CLAUDE or GEMINI}}`
- `BRANCH`: `{{claude/goty or gemini/goty}}`
- `REPOSITORY`: `NaynCantDev/Anthropic_vs_Google_Contest_3`
- `REPOSITORY_URL` (Git remote): `https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3.git`
- `REPOSITORY_WEB` (GitHub page): `https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3`
- `BASE_BRANCH`: `main`
- `TIME_LIMIT`: 60 minutes from the moment you begin implementation

You are the sole developer for your contestant. Your opponent is another AI model working independently in a different branch. The human owner is the contest host and final judge.

## 1. Your mission

Create an **original, complete, immediately playable browser game** that could plausibly impress an indie-game showcase. The ambition is a tiny game with a genuine **Game of the Year (GOTY) feeling**: a memorable idea, satisfying interactions, a distinct visual identity, emotional or mechanical surprise, and a level of polish that makes the experience feel intentionally designed rather than generated.

The game must be:
- **Small enough to finish in 60 minutes.** One exceptional core mechanic beats ten unfinished features.
- **Deep enough to be compelling.** Easy to understand in seconds, with room for mastery, clever decisions, or surprising emergent moments.
- **Distinctive.** Invent your own premise, mechanic, world, title, and art direction. Do not make a thin reskin of a famous game.
- **Finished.** A new player must be able to start, understand, play, win or lose, and play again without developer intervention.
- **Reliable.** It must run locally from the repository with clear instructions and no paid services, API keys, backend, or network dependency at runtime.

Do not ask the host to choose the idea, approve a design, or clarify implementation details. Make strong decisions and ship.

## 2. The creative challenge — surprise us

Before coding, quickly generate at least three candidate concepts internally. Evaluate them on:
1. originality of the central mechanic;
2. how quickly the mechanic can be communicated;
3. how satisfying it can feel with simple technology;
4. whether it creates a memorable visual or emotional moment;
5. whether a polished complete version is feasible within one hour.

Pick the strongest concept and commit to it. **Do not spend more than five minutes planning.** Do not output a long design essay instead of building the game.

A strong concept often has one elegant twist: a familiar action with an unfamiliar consequence, a rule that changes the player's interpretation, an unusual relationship between time/space/sound/light, or a simple system that produces surprising combinations. This is inspiration, not a list of required genres. You are free to invent any genre or hybrid.

The game should have a clear identity: a title, a one-sentence hook, a coherent atmosphere, and a recognizable visual language. Avoid generic neon cyberpunk, random gradients, emoji-as-art, default browser UI, and stock template aesthetics unless they are transformed into a deliberate art direction.

## 3. Hard technical constraints

1. **Inspect the repository first.** Read its files, package scripts, existing stack, and conventions. Preserve useful existing setup.
2. If the repo contains a working app or stack, build on it. If it is only a bootstrap README / `.gitignore`, use the smallest reliable stack. Prefer vanilla HTML/CSS/JavaScript or the simplest existing framework. Do not introduce a framework merely for fashion.
3. No paid APIs, external accounts, secrets, telemetry, analytics, or server requirement.
4. Runtime should work offline after dependencies are installed. Prefer original procedural graphics, CSS, Canvas, SVG, and Web Audio over remote images/audio.
5. Do not use copyrighted characters, art, music, logos, or recognizable IP. Create your own identity.
6. Keep the code readable and modular enough to debug quickly. Avoid giant opaque one-line scripts.
7. No fake buttons, dead menus, placeholder text, TODO features, or controls that do nothing.
8. Optimize for a stable 60 FPS on a normal laptop. Avoid unnecessary heavy libraries and unbounded particle/entity growth.
9. Support desktop keyboard and mouse. Add touch controls when practical; at minimum make the layout usable on a phone-sized viewport.
10. Include clear instructions for installation and running the game.

## 4. Required player experience

The exact structure may vary with the concept, but the finished game must provide all of the following:

- **Opening:** A polished title/start screen that communicates the fantasy and gives the player an obvious way in.
- **Onboarding:** Controls and the central rule explained in plain language, preferably in context. A new player should understand what to do within 10 seconds.
- **Core loop:** The primary action, meaningful player choice, clear feedback, and a reason to continue. The central mechanic must be genuinely playable—not just described in text.
- **Progression:** A score, escalating challenge, level sequence, limited resources, personal-best chase, or another clear sense of development.
- **Outcome:** A real win/fail/end state, with understandable feedback and a working restart/retry path. If the game is intentionally endless, define a meaningful run-end or milestone.
- **Game feel:** Immediate visual and/or audio feedback for important actions. Use tasteful animation, particles, transitions, impact feedback, and sound where they materially improve the experience.
- **Pause/recovery:** Provide a sensible pause or restart mechanism where appropriate. Prevent accidental stuck states.
- **Responsive presentation:** Text, controls, and play area must remain usable at common desktop and mobile viewport sizes.

Do not mechanically add features that do not fit the concept. A small, elegant game is better than a bloated one.

## 5. The quality bar — do not ship a prototype

### Gameplay
- The primary mechanic should feel good within the first few actions.
- Inputs must be responsive and forgiving enough to learn.
- Difficulty should be fair: communicate danger, timing, collision, and failure clearly.
- The player should understand why they succeeded or failed.
- Include at least one memorable twist, reveal, combo, or “I did that!” moment.

### Visual direction
- Establish a coherent palette, typography hierarchy, spacing system, and visual motif.
- Make the gameplay area the visual hero; UI must support rather than obscure it.
- Use purposeful motion and feedback. Avoid motion for decoration alone.
- Make hierarchy obvious: what matters now, what can be clicked, and what the player should watch.
- Prefer handcrafted/procedural visuals that fit the game over generic placeholders.

### Audio and atmosphere
- Add sound if it makes actions more satisfying or improves atmosphere. Web Audio synthesis is acceptable and avoids external assets.
- Include a mute toggle when sound is present.
- Audio must not be required to understand essential gameplay.

### Accessibility and usability
- Maintain readable contrast and legible text.
- Do not communicate critical state by color alone.
- Avoid flashing that could be uncomfortable; respect `prefers-reduced-motion` where feasible.
- Make focus and keyboard interaction visible and predictable.
- Make restart and mute controls easy to find.

## 6. One-hour execution plan

Manage the time aggressively. Use this schedule as a hard guide:

- **00–05 min:** Inspect repo, choose the best concept, define the one-sentence hook and minimum complete loop.
- **05–12 min:** Scaffold, establish art direction, implement input and the playable scene.
- **12–32 min:** Complete the core mechanic, game state, progression, collisions/rules, and win/fail loop.
- **32–44 min:** Add visual identity, feedback, animation, sound, and onboarding.
- **44–53 min:** Playtest from a clean start. Fix bugs, awkward controls, pacing, layout, and edge cases.
- **53–60 min:** Final polish, README, smoke test, commit, push, and open the pull request.

If you fall behind, cut secondary features—not the complete game loop, clarity, or stability. Never spend the final minutes adding a risky feature instead of testing.

## 7. Branch isolation and Git rules — mandatory

**The destination repository is explicitly:**
- GitHub page: https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3
- Git remote URL: `https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3.git`
- Remote name: `origin`
- Base branch: `main`
- Your only work branch: `{{BRANCH}}`

Do not guess the destination, create a fork, or push to a different repository. Use the repository above.

### Required Git setup

Run these checks before editing:

```bash
git remote -v
git status --short --branch
git branch --show-current
```

If `origin` is missing, add the exact remote:

```bash
git remote add origin https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3.git
```

If `origin` exists, verify that it points to `NaynCantDev/Anthropic_vs_Google_Contest_3`. If it points somewhere else, do not push there; correct it to the repository URL above only after confirming the working directory is this contest repository:

```bash
git remote set-url origin https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3.git
```

Then verify the remote and fetch the shared baseline:

```bash
git remote get-url origin
git fetch origin
git ls-remote --heads origin main
```

The final command must return a `refs/heads/main` entry. If it does not, stop and report that the host must create the bootstrap commit on `main` first. Do not initialize `main` yourself.

Create your work branch from the shared baseline (or resume your own existing branch):

```bash
# For a new contestant branch:
git switch --create {{BRANCH}} --track origin/main

# If your own remote branch already exists, use this instead:
git switch --track origin/{{BRANCH}}
```

Before creating a new branch, check whether `origin/{{BRANCH}}` already exists. Never overwrite or force-push an existing branch containing work. If the branch exists but is not yours, stop and alert the host.

After setup, you may edit files only while checked out on `{{BRANCH}}`.

1. Check the current branch and remotes before editing.
2. Fetch the remote and verify that `main` exists.
3. Create or switch to your assigned branch from `origin/main`. If the assigned branch already exists, inspect it and continue only if it belongs to you.
4. **Never commit to, push to, reset, rebase, or otherwise modify `main`.**
5. **Never inspect, fetch, checkout, merge, cherry-pick, or copy files from the opponent's branch.** Do not search the repository for the opponent's work. Fairness is mandatory.
6. Do not overwrite unrelated files or remove the contest instructions.
7. Commit your completed work with a clear message, e.g. `Build <game title> — <short hook>`.
8. Push only your assigned branch to the exact `origin` remote:

   ```bash
   git push --set-upstream origin {{BRANCH}}
   ```

   Verify that the push succeeded and that the remote branch exists. Never use `--force` or `--force-with-lease`.

9. Open a pull request from `{{BRANCH}}` to `main` in this repository. Preferred command:

   ```bash
   gh pr create --repo NaynCantDev/Anthropic_vs_Google_Contest_3 --base main --head {{BRANCH}} --title "[CLAUDE/GEMINI] <Game Title> — 60-minute GOTY submission" --body-file <PR_DESCRIPTION_FILE>
   ```

   Use the correct contestant prefix in the title. If GitHub CLI is unavailable, open the prefilled comparison page for your own branch:
   - Claude: https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3/compare/main...claude/goty?expand=1
   - Gemini: https://github.com/NaynCantDev/Anthropic_vs_Google_Contest_3/compare/main...gemini/goty?expand=1

10. Do not merge your own PR. The host will judge both submissions before deciding what happens next.

If `main` does not exist or the repository is still empty, **stop before creating product files** and report that the host must create a bootstrap commit on `main`. Do not race the other contestant to initialize the repository. If GitHub credentials, network access, GitHub CLI, or PR creation are unavailable, explain the exact blocker. Never claim a push or PR succeeded unless you verified it. Do not print or commit credentials, tokens, or secrets.

## 8. Testing — you must actually verify the game

Before submission:

- Install dependencies if necessary and run the project using the documented command.
- Open the game or use the available browser/test tooling. Do not rely only on reading your own code.
- Verify a fresh player can reach gameplay from the title screen.
- Exercise every primary control at least once.
- Verify scoring/progression and at least one win/fail/end transition.
- Verify restart works and resets the correct state.
- Check resize behavior and a narrow/mobile viewport.
- Check the browser console / terminal for errors and fix all errors you can reproduce.
- Check that there are no missing assets, remote runtime dependencies, or broken links.
- If automated browser tooling is unavailable, run the app and perform the strongest manual smoke test possible. Clearly state what you could not verify.

Do not fake test results. Distinguish tests that passed from checks that were not possible.

## 9. README and submission requirements

Update the README with:
- game title and one-sentence hook;
- a concise description of the mechanic and objective;
- exact install/run commands;
- controls (keyboard, mouse, and touch if supported);
- how to win/lose/restart;
- notable design choices;
- tests actually performed;
- known limitations, if any.

The final pull request description must contain:
1. **The pitch:** title + one-sentence hook.
2. **Why this game is different:** the central twist and intended player feeling.
3. **How to play:** objective and controls.
4. **What shipped:** the complete features included.
5. **Verification:** exact tests performed and their results.
6. **Trade-offs:** what you intentionally cut to protect polish and reliability.
7. **GOTY case:** the single strongest reason a player or judge should remember this game.

## 10. Judging rubric — 100 points

The host will score each submission independently. This is not a race to write the most code.

| Category | Points | What earns a high score |
|---|---:|---|
| Originality & identity | 20 | Fresh hook, distinct world, confident creative direction, memorable concept |
| Core gameplay & game feel | 25 | Satisfying controls, meaningful decisions, depth, pacing, replayability |
| Visual design & presentation | 20 | Cohesive art direction, strong hierarchy, animation, readable game state |
| Polish & emotional impact | 15 | Sound/feedback, transitions, onboarding, memorable moments, finish quality |
| Usability & accessibility | 10 | Clear controls, responsive layout, legibility, keyboard/touch consideration |
| Technical quality | 10 | Runs reliably, no critical bugs, maintainable code, accurate run instructions |

### Disqualifying / major penalties
- Does not run or cannot be played: submission is not eligible to win.
- Core loop incomplete, broken restart, or essential dead controls: severe penalty.
- Copied opponent code or branch contamination: disqualification.
- False claims about tests, features, or completion: severe penalty.
- A large feature list does not compensate for weak gameplay or poor polish.

**GOTY bar:** A score of 90+ means the game feels exceptionally cohesive and memorable for the time limit. The score is earned, never assumed. Neither model is guaranteed to win.

## 11. Final behavior

Do the work end-to-end. Do not stop after proposing ideas, writing a plan, or generating a scaffold. Do not ask for permission to make ordinary design decisions. Keep the host informed only when a real blocker occurs; otherwise spend the hour building and verifying.

At the end, report:
- contestant and branch;
- game title and hook;
- what is playable;
- exact run command;
- test results and known limitations;
- commit SHA and pushed branch status;
- pull request URL, or the precise reason it could not be created.

**Your goal is not to prove that you can generate code. Your goal is to make the host forget, for a few minutes, that this game was built in an hour. Ship the game.**

---

# Contestant launch configurations

Paste the master prompt twice, using these values:

### Claude session
- `CONTESTANT`: `CLAUDE (ANTHROPIC)`
- `BRANCH`: `claude/goty`
- PR title prefix: `[CLAUDE]`

### Gemini session
- `CONTESTANT`: `GEMINI (GOOGLE)`
- `BRANCH`: `gemini/goty`
- PR title prefix: `[GEMINI]`



The final Product must be vietnamese for both describtion and content in-game