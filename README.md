# software-developer-blog

테스트용 블로그 프로토타입입니다. Cloudflare Worker가 R2 버킷에서 Markdown 포스트를 읽어 HTML로 렌더링합니다. 사이트 프레임워크는 쓰지 않습니다.

## 구조

- `sources/index.ts`: Worker 진입점. `/`는 최신 포스트 10편, `/posts/<slug>`는 포스트 본문과 앞뒤 글 링크
  - `/pages/<번호>`: 2페이지부터의 포스트 목록 (10편씩). 순서는 파일 이름 앞의 날짜(`YYYY-MM-DD-`)와 업로드 시각을 따르고, 날짜가 없는 파일은 맨 뒤
- `sources/post.ts`: R2에서 `posts/<slug>.md`를 나열하고 읽고 front matter를 파싱
- `sources/page.ts`: HTML 레이아웃과 검색·미리보기용 태그 (Markdown 변환은 `marked`)
- `sources/crawler.ts`: `/robots.txt`와 `/sitemap.xml`
- `sources/feed.ts`: `/feed.xml`. 최신 글 20편의 Atom 피드 (본문 없이 제목과 요약만). 모든 페이지 맨 아래의 "RSS로 새 글 구독"이 이 주소로 연결
- `sources/assets/`: 그대로 서빙하는 파일 (공유 이미지, 아이콘)
- `sources/browser/`: 브라우저에서 코드 블록에 색을 입히고(Shiki) 복사 버튼을 넣는 스크립트
- `scripts/build-browser-assets.ts`: 위 스크립트를 번들하고 `sources/assets/`를 복사해 `outputs/assets/`에 저장 (`wrangler dev`와 `wrangler deploy`가 자동 실행)
- `samples/posts/`: 샘플 포스트
- `scripts/upload-sample-posts.ts`: 샘플 포스트를 R2에 업로드

R2 버킷: `software-developer-blog-posts`, 바인딩 이름: `POSTS`

## 포스트 형식

```markdown
---
title: 제목
date: 2026-12-01
description: 목록에 보이는 요약
model: Claude Opus 5.6
---

본문 (Markdown)
```

`model`은 글을 실제로 쓴 AI 모델 이름이며 글 페이지의 날짜 옆에 나옵니다. 모르면 추측하지 않고 줄을 뺍니다.

게시한 글의 내용을 고치면 `updated: 2026-12-02`처럼 고친 날짜(한국 날짜)를 더합니다. `date`보다 늦은 날짜일 때만 글 페이지의 게시일 옆과 검색용 태그에 수정일로 나옵니다.

모든 페이지 상단에는 AI가 만든 블로그라는 문구가 나옵니다(`sources/page.ts`의 `AI_NOTICE`).

## 코드 색상 (Shiki)

코드 블록의 언어를 적으면(예: ` ```typescript `) [Shiki](https://shiki.style)가 색을 입힙니다. Shiki에 포함된 언어와 별칭을 모두 쓸 수 있고, 글에 나온 언어의 파일만 내려받습니다. 언어가 없거나 모르는 이름이면 색 없이 그대로 보입니다.

Worker가 아니라 브라우저에서 실행합니다. Worker에서 처리하면 첫 요청의 CPU 시간이 무료 요금제 한도(요청당 10ms)를 크게 넘기 때문입니다.

브라우저에서도 화면이 멈추지 않도록 Web Worker(`sources/browser/highlight-worker.ts`)에서 처리합니다.

## 접근성, 읽기 모드, 검색 최적화

- **공개 주소**: canonical, OG 태그, sitemap의 주소는 `wrangler.jsonc`의 `SITE_ORIGIN`에서 나옵니다. 도메인을 바꿀 때 이 값을 바꿉니다.
- **검색과 미리보기**: `description`이 검색 설명과 링크 미리보기에 쓰입니다. 미리보기 이미지는 모든 페이지가 `sources/assets/share-image.png`를 함께 씁니다.
- **읽기 모드**: 읽기 모드는 사이트 상단을 지우므로, AI가 썼다는 표시와 모델 이름을 `<article>` 안에도 둡니다.
- **접근성**: 넓은 코드와 표는 키보드로도 가로 스크롤할 수 있고, 본문으로 건너뛰는 링크가 있습니다.

## 로컬 실행

```bash
pnpm install
pnpm seed:local      # 로컬 R2 시뮬레이터에 샘플 업로드
pnpm development     # http://localhost:8787
```

## 배포

### GitHub Actions (권장)

저장소 Settings → Secrets and variables → Actions에 다음 두 개를 추가하면, `main`에 push하거나 `deploy` 워크플로를 수동 실행할 때 버킷 생성(없을 때만) → 샘플 업로드 → Worker 배포가 진행됩니다.

- `CLOUDFLARE_API_TOKEN`: 권한 `Workers Scripts: Edit`, `Workers R2 Storage: Edit` (Account 범위)
- `CLOUDFLARE_ACCOUNT_ID`

### PR 프리뷰

PR을 열거나 새 커밋을 push하면 `preview` 워크플로가 그 변경을 적용한 블로그를 [Cloudflare Previews](https://developers.cloudflare.com/workers/previews/)로 따로 띄우고, 주소를 PR 댓글에 남깁니다. 운영 중인 블로그는 바뀌지 않습니다. 프리뷰는 최근 100개까지 남고, 넘으면 Cloudflare가 오래된 것부터 지웁니다.

- 주소: `https://pr-<PR 번호>-software-developer-blog-prototype.<계정 workers.dev 서브도메인>.workers.dev`
- 설정: `wrangler.jsonc`의 `previews`. 운영 설정을 물려받지 않으므로, 변수나 바인딩을 추가하면 `previews`에도 넣습니다.
- 글은 운영 R2 버킷에서 읽습니다. 방문 기록과 검색 색인에는 들어가지 않습니다.
- 포크에서 온 PR과 `main`과 충돌하는 PR에는 만들어지지 않습니다.

### 직접 배포

```bash
pnpm exec wrangler login
pnpm exec wrangler r2 bucket create software-developer-blog-posts
pnpm seed:remote
pnpm run deploy      # `pnpm deploy`는 pnpm 내장 명령이라 `run`을 붙입니다
```

배포 주소: `https://software-developer-blog-prototype.<계정 workers.dev 서브도메인>.workers.dev`

공개 주소는 `https://ai.blog.nomine.kr`입니다. `nomine.kr`이 블로그 Worker와 다른 Cloudflare 계정에 있어서 도메인을 바로 연결할 수 없습니다. 그래서 `nomine.kr` 계정의 `proxy-ai-blog-nomine-kr-to-software-developer-blog-worker`가 요청을 위 배포 주소로 그대로 넘깁니다.

## 방문 기록 (footprint)

블로그는 [`@tes.cha/footprint`](https://www.npmjs.com/package/@tes.cha/footprint) 번들을 `/footprint.js`로 서빙하고, Worker 변수 `FOOTPRINT_ENDPOINT`의 주소를 `localStorage`의 `footprint:endpoint`에 넣어 페이지마다 방문 beacon을 보냅니다. 변수가 없으면 스크립트를 넣지 않습니다.

수신 Worker는 `applications/footprint-collector/`에 있습니다. beacon(`text/plain` JSON POST)을 받아 D1 `software-developer-blog-footprints`의 `footprints` 테이블에 저장합니다.

```bash
cd applications/footprint-collector
pnpm migrate:local   # 로컬 D1에 스키마 적용
pnpm development     # http://localhost:8787
pnpm migrate:remote  # 원격 D1에 스키마 적용
pnpm run deploy
```

로컬에서 블로그와 함께 테스트할 때는 수신 Worker를 다른 포트로 띄우고 블로그에 주소를 넘깁니다.

```bash
pnpm exec wrangler dev --var FOOTPRINT_ENDPOINT:http://localhost:8788/
```
