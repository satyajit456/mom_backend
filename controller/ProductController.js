const fs = require("fs");
const path = require("path");
const axios = require("axios");
const sharp = require("sharp");
const FormData = require("form-data");

// const OPENAI_API_KEY = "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";

// exports.generateProductFromImage = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ message: "No image uploaded" });
//     }

//     const imagePath = path.resolve(req.file.path);

//     // Resize and compress image
//     const buffer = await sharp(imagePath)
//       .resize({ width: 512 })
//       .jpeg({ quality: 70 })
//       .toBuffer();

//     // Convert to Base64 Data URL
//     const base64Image = `data:image/jpeg;base64,${buffer.toString("base64")}`;

//     // Cleanup uploaded file
//     fs.unlinkSync(imagePath);

//     // ✅ OpenAI request payload (correct format)
//     const payload = {
//       model: "gpt-4.1-mini",
//       messages: [
//         {
//           role: "user",
//           content: [
//             {
//               type: "text",
//               text:
//                 "You are an expert e-commerce copywriter. Based on this product image, generate:\n\n" +
//                 "1. A catchy product title\n" +
//                 "2. A detailed product description\n" +
//                 "3. 3 short customer reviews\n\n" +
//                 "Return the output in **valid JSON format** with keys: title, description, and reviews (as an array).",
//             },
//             {
//               type: "image_url",
//               image_url: { url: base64Image },
//             },
//           ],
//         },
//       ],
//       temperature: 0.7,
//       max_tokens: 800, // ✅ Correct parameter
//     };

//     // Send to OpenAI
//     const response = await axios.post(
//       "https://api.openai.com/v1/chat/completions",
//       payload,
//       {
//         headers: {
//           Authorization: `Bearer ${OPENAI_API_KEY}`,
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     const message = response.data.choices[0].message.content;

//     // Try parsing JSON output
//     let parsed;
//     try {
//       parsed = JSON.parse(message);
//     } catch {
//       parsed = { raw_text: message }; // fallback if AI didn’t output pure JSON
//     }

//     res.status(200).json({
//       message: "✅ Product details generated successfully",
//       productDetails: parsed,
//     });
//   } catch (error) {
//     console.error(
//       "Error generating product details:",
//       error.response?.data || error.message
//     );
//     res.status(500).json({ error: error.response?.data || error.message });
//   }
// };




const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta2/models/text-bison-001:generate";

const headers = {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${process.env.GEMINI_API_KEY}`, // Google Cloud API key or OAuth token
};

/** Generate product content from image or title */
exports.generateProductContent = async (req, res) => {
  try {
    const { title } = req.body;
    const imageFile = req.file;

    if (!title && !imageFile) {
      return res.status(400).json({ error: "Please provide a title or an image" });
    }

    let prompt = "Generate a product description and 3 short customer reviews.\n";

    if (title) {
      prompt += `Product title: ${title}\n`;
    }

    if (imageFile) {
      const imageData = fs.readFileSync(imageFile.path, { encoding: "base64" });
      prompt += `Product image (base64): [${imageData}]\n`;
    }

    prompt += `
Instructions:
1. Generate an improved product title.
2. Generate a detailed product description (100-150 words).
3. Generate 3 short customer reviews (realistic style).
`;

    // Call Gemini AI
    const response = await axios.post(
      GEMINI_API,
      {
        prompt: prompt,
        temperature: 0.7,
        maxOutputTokens: 500,
      },
      { headers }
    );

    const generatedText = response.data?.candidates?.[0]?.output || "";

    // Delete uploaded image if exists
    if (imageFile) fs.unlinkSync(imageFile.path);

    // Parse output into title, description, reviews
    const lines = generatedText.split(/\n/).filter(Boolean);
    const improvedTitle = lines[0] || title || "Generated Product Title";
    const description = lines[1] || "";
    const reviews = lines.slice(2, 5); // next 3 lines

    res.status(200).json({
      message: "Product content generated successfully",
      title: improvedTitle,
      description,
      reviews,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};