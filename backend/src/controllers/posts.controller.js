import { withAccountWrites } from '../services/accountWrites.js';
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
  const userId = request.user.id;
  const post = await withAccountWrites([userId], () => posts.createPost(userId, request.validated.body));
  response.status(201).json({ post });
}

export async function update(request, response) {
  const userId = request.user.id;
  const post = await withAccountWrites([userId], () =>
    posts.updatePost(userId, request.validated.params.id, request.validated.body),
  );

  response.json({ post });
}

export async function remove(request, response) {
  const userId = request.user.id;
  await withAccountWrites([userId], () => posts.deletePost(userId, request.validated.params.id));
  response.status(204).end();
}
