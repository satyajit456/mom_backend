const fs = require("fs");
const path = require("path");
const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("ffmpeg-static");
const axios = require("axios");
const Video = require("../model/VideoModel");



const ASSEMBLYAI_API = "https://api.assemblyai.com/v2";
const headers = { authorization: process.env.ASSEMBLYAI_API_KEY };

/** Upload local video to AssemblyAI */
const uploadToAssemblyAI = async (filePath) => {
  const fileStream = fs.createReadStream(filePath);
  const response = await axios.post(`${ASSEMBLYAI_API}/upload`, fileStream, {
    headers: {
      ...headers,
      "transfer-encoding": "chunked",
    },
  });
  return response.data.upload_url;
};

/** Start transcription + summary request */
const startTranscription = async (uploadUrl) => {
  const response = await axios.post(
    `${ASSEMBLYAI_API}/transcript`,
    {
      audio_url: uploadUrl,
      summarization: true,
      summary_model: "informative", 
      summary_type: "paragraph",
    },
    { headers }
  );
  return response.data.id;
};

/** Poll until complete */
const pollTranscription = async (id) => {
  while (true) {
    const res = await axios.get(`${ASSEMBLYAI_API}/transcript/${id}`, {
      headers,
    });
    const status = res.data.status;

    if (status === "completed") return res.data;
    if (status === "error") throw new Error(res.data.error);

    await new Promise((r) => setTimeout(r, 10000)); 
  }
};

/** Extract numbered key points from the text */
const extractKeyPoints = (text) => {
  if (!text) return [];
  const sentences = text
    .split(/[.!?]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
  return sentences.slice(0, 5).map((point, index) => `${point}`);
};

exports.processVideo = async (req, res) => {
  try {
    const filePath = req.file.path;
    const originalFileName = req.file.originalname;

    console.log("Uploading video to AssemblyAI...");
    const uploadUrl = await uploadToAssemblyAI(filePath);
    console.log("Uploaded successfully:", uploadUrl);

    const transcriptId = await startTranscription(uploadUrl);
    console.log("Transcription started:", transcriptId);

    const result = await pollTranscription(transcriptId);

    // ✅ Move file instead of deleting
    const uploadsDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

    const newFilePath = path.join(uploadsDir, originalFileName);
    fs.renameSync(filePath, newFilePath);

    // Build URL that frontend can use to play video
    const serverBaseUrl = `${req.protocol}://${req.get("host")}`;
    const publicVideoUrl = `${serverBaseUrl}/uploads/${encodeURIComponent(originalFileName)}`;

    // Extract AI data
    const summary = result.summary || "No summary generated.";
    const keyPoints = extractKeyPoints(result.summary || result.text);
    const title = req.body.title || originalFileName.replace(/\.[^/.]+$/, "");

    // Save record to MongoDB
    const videoData = await Video.create({
      title,
      summary,
      keyPoints: keyPoints.map((p) => ({ text: p })),
      videoUrl: publicVideoUrl,
    });

    res.status(200).json({
      statusCode:200,
      message: "Video processed and saved successfully",
      video: videoData,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

//get video details by id
exports.getVideoById = async (req, res) => {
  try {
    const { id } = req.query; 

    if (!id) {
      return res.status(400).json({ message: "Video ID is required" });
    }

    const video = await Video.findById(id);

    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    res.status(200).json({
      statusCode: 200,
      message: "Video fetched successfully",
      data: video,
    });
  } catch (error) {
    console.error("Error fetching video by ID:", error);
    res.status(500).json({
      statusCode: 500,
      message: "Failed to fetch video",
      error: error.message,
    });
  }
};

//get all saved video
exports.getAllVideos = async (req, res) => {
  try {
    const videos = await Video.find({}, { summary: 1, createdAt: 1 })
      .sort({ createdAt: -1 });

    // Format the response
    const formattedVideos = videos.map(video => ({
      id: video._id,
      summary: video.summary || 'No summary available',
      date: new Date(video.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    }));

    res.status(200).json({
      statusCode: 200,
      message: 'All video summaries fetched successfully',
      count: formattedVideos.length,
      data: formattedVideos,
    });
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({
      statusCode: 500,
      error: 'Failed to fetch videos',
    });
  }
};



//dashboard vide data
exports.getDashboardData = async (req, res) => {
  try {
    // Total number of videos in DB
    const totalVideos = await Video.countDocuments();

    // Date range for today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Number of videos uploaded today
    const todayVideos = await Video.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    });

    // Fetch the 5 most recent videos (only selected fields)
    const recentVideos = await Video.find({}, { 
      _id: 1, 
      summary: 1, 
      videoUrl: 1, 
      createdAt: 1 
    })
      .sort({ createdAt: -1 })
      .limit(5);

    // Success response
    res.status(200).json({
      statusCode: 200,
      message: 'Dashboard data fetched successfully',
      totalVideos,
      todayVideos,
      recentVideos,
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      statusCode: 500,
      error: 'Failed to fetch dashboard data',
    });
  }
};



//login
exports.login = (req, res) => {
  const { email, password } = req.body;

  // Static credentials
  const staticEmail = "mom@gmail.com";
  const staticPassword = "12345678";

  if (email === staticEmail && password === staticPassword) {
    return res.status(200).json({
      statusCode: 200,
      message: "Login successful",
      user: {
        name: "Mom",
        email: staticEmail,
      },
    });
  } else {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }
};

