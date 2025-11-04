const express = require("express");
const Router = express.Router();
const upload = require("../middleware/upload");
const { generateProductFromImage, generateProductContent } = require("../controller/ProductController");

// Router.post("/generate-product", upload.single("image"), generateProductFromImage);
Router.post("/generate-product", upload.single("image"), generateProductContent);

module.exports = Router;
