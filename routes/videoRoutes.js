const express = require("express");
const Router = express.Router();
const upload = require("../middleware/upload");
const { processVideo, getAllVideos, getDashboardData, getVideoById, login } = require("../controller/VideoController");

// Router.post("/upload", upload.single("video"), processVideo);
Router.post("/upload", upload.single("video"), processVideo);
Router.get("/getvideos",getAllVideos);
Router.get("/getdata",getDashboardData);
Router.get("/getdetails",getVideoById);
Router.post("/login", login);


module.exports = Router;
