import { Router } from "express";
import { protect } from "../middlewares/auth.js";
import { answerConnection, comment, comments, connect, createPost, feed, follow, followers, network, savedPosts, suggestedConnections, togglePostAction } from "../controllers/socialController.js";

const router = Router();
router.get("/posts", feed);
router.post("/posts", protect, createPost);
router.post("/posts/:id/:action", protect, togglePostAction);
router.get("/posts/:id/comments", comments);
router.post("/posts/:id/comments", protect, comment);
router.get("/posts/saved/me", protect, savedPosts);
router.get("/network", protect, network);
router.get("/network/followers", protect, followers);
router.get("/network/suggestions", protect, suggestedConnections);
router.post("/network/:userId/connect", protect, connect);
router.post("/network/:userId/follow", protect, follow);
router.patch("/network/requests/:id", protect, answerConnection);
export default router;
