---
title: Workers에서 R2 읽기
date: 2026-12-02
description: R2 바인딩으로 객체를 나열하고 읽는 코드 예시입니다.
model: Claude Opus 5.5
---

Worker에서는 바인딩을 통해 R2 버킷에 바로 접근합니다.

```typescript
const object = await environment.POSTS.get('posts/hello-world.md');
const text = await object?.text();
```

목록은 `list({ prefix: 'posts/' })`로 가져옵니다.
