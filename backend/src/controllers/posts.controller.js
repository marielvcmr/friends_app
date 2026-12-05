import * as posts from '../services/posts.service.js';

export async function listWall(request, response) {
  const result = await posts.listWallPosts(
    request.user.id,
    request.validated.params.id,
    request.validated.query,
  );

  response.json(result);
}

export async function create(request, response) {
  const post = await posts.createPost(request.user.id, request.validated.body);
  response.status(201).json({ post });
}

export async function update(request, response) {
  const post = await posts.updatePost(
    request.user.id,
    request.validated.params.id,
    request.validated.body,
  );

  response.json({ post });
}

export async function remove(request, response) {
  await posts.deletePost(request.user.id, request.validated.params.id);
  response.status(204).end();
}