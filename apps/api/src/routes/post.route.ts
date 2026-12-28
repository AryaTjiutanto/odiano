import requireAccessToken from "../middlewares/requireAccessToken.middleware.js";
import express from "express"
import { create as createPost, deletePost, getUserPosts, index as indexPost, show as showPost } from "../controllers/post.controller.js";
import { createComment, deleteComment, getComment, getComments, getCurrentUserComments } from "../controllers/postComment.controller.js";
import { createPostCommentSchema, createPostApiSchema } from "@odiano/shared";
import { validateData } from "../middlewares/validateData.middleware.js";
import optionalAuth from "../middlewares/optionalAuth.middleware.js";
import { createPostLike, deletePostLike } from "../controllers/like.controller.js";
import { apiLimiter, consume, createPostLimiter, likeLimiter, postIndexLimiter } from "../libs/limiter/index.js";
import commentLimiter from "../libs/limiter/limiters/createComment.limiter.js";
import requireValidSession from "../middlewares/requireValidSession.middleware.js";

const router = express.Router();

router.get("/", consume(postIndexLimiter), optionalAuth, indexPost);
router.post("/create", requireAccessToken, requireValidSession, consume(createPostLimiter), validateData(createPostApiSchema), createPost);

// post user
router.get("/user/:username", consume(apiLimiter), optionalAuth, getUserPosts);

// like
router.post("/:postId/like", consume(likeLimiter), requireAccessToken, requireValidSession, createPostLike)
router.delete("/:postId/like/delete", consume(likeLimiter), requireAccessToken, requireValidSession, deletePostLike)

// comments
router.post("/comment/create", consume(commentLimiter), requireAccessToken, requireValidSession, validateData(createPostCommentSchema), createComment)
router.delete("/comment/:commentId", consume(commentLimiter), requireAccessToken, requireValidSession, deleteComment)

router.get("/:postId/comments/me", consume(apiLimiter), requireAccessToken, getCurrentUserComments)
router.get("/:postId/comments", consume(apiLimiter), optionalAuth, getComments)
router.get("/:postId/comment/:commentId", consume(apiLimiter), optionalAuth, getComment);

// post detail
router.get("/:postPublicId", consume(apiLimiter), optionalAuth, showPost);

// delete post
router.delete("/:postId", consume(apiLimiter), requireAccessToken, requireValidSession, deletePost);

export default router;