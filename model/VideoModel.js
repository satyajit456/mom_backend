const mongoose = require("mongoose");

const VideoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true },
    keyPoints: {
      type: [
        {
          text: { type: String, required: true },
          _id: false,
        },
      ],
      default: [],
    },
    videoUrl: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Video", VideoSchema);
