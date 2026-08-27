const express = require("express");
const multer = require("multer");
const fs = require("fs");

const { PDFParse } = require("pdf-parse");
const { InferenceClient } = require("@huggingface/inference");

const DocumentChunk = require("../models/DocumentChunk");

require("dotenv").config();

const router = express.Router();


// =====================================================
// HUGGING FACE CLIENT
// =====================================================

const hf = new InferenceClient(
  process.env.HF_TOKEN
);


// =====================================================
// MULTER CONFIGURATION
// =====================================================

const upload = multer({
  dest: "uploads/"
});


// =====================================================
// TEXT CHUNKING FUNCTION
// =====================================================

function splitTextIntoChunks(
  text,
  chunkSize = 1000,
  overlap = 200
) {

  const chunks = [];

  let start = 0;

  while (start < text.length) {

    const end = start + chunkSize;

    const chunk = text
      .slice(start, end)
      .trim();

    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    start += chunkSize - overlap;
  }

  return chunks;
}


// =====================================================
// CREATE EMBEDDING
// =====================================================

async function createEmbedding(text) {

  const result = await hf.featureExtraction({

    model:
      "sentence-transformers/all-MiniLM-L6-v2",

    inputs: text

  });

  return result;
}


// =====================================================
// UPLOAD PDF
// =====================================================

router.post(
  "/upload",
upload.single("pdf"),

  async (req, res) => {

    let parser = null;

    try {

      // =================================================
      // 1. CHECK FILE
      // =================================================

      if (!req.file) {

        return res.status(400).json({

          message:
            "Please upload a PDF file"

        });

      }


      console.log("\n==============================");

      console.log(
        "File received:",
        req.file.originalname
      );

      console.log("==============================");


      // =================================================
      // 2. READ PDF FILE
      // =================================================

      const dataBuffer =
        fs.readFileSync(req.file.path);


      // =================================================
      // 3. CREATE PDF PARSER
      // =================================================

      parser = new PDFParse({
        data: dataBuffer
      });


      // =================================================
      // 4. EXTRACT TEXT
      // =================================================

      const result =
        await parser.getText();

      const extractedText =
        result.text;


      console.log(
        "\nTEXT LENGTH:",
        extractedText.length
      );


      // =================================================
      // 5. CHECK EXTRACTED TEXT
      // =================================================

      if (
        !extractedText ||
        extractedText.trim().length === 0
      ) {

        return res.status(400).json({

          message:
            "No text found in this PDF"

        });

      }


      // =================================================
      // 6. CREATE CHUNKS
      // =================================================

      const chunks =
        splitTextIntoChunks(
          extractedText,
          1000,
          200
        );


      console.log(
        "\nNUMBER OF CHUNKS:",
        chunks.length
      );


      // =================================================
      // 7. CREATE EMBEDDINGS + SAVE TO MONGODB
      // =================================================

      const embeddedChunks = [];


      for (
        let i = 0;
        i < chunks.length;
        i++
      ) {

        const chunk =
          chunks[i];


        console.log(
          `\nCreating embedding for Chunk ${i + 1}...`
        );


        // ---------------------------------------------
        // Create embedding
        // ---------------------------------------------

        const embedding =
          await createEmbedding(chunk);


        console.log(
          `Embedding created for Chunk ${i + 1}`
        );


        // ---------------------------------------------
        // Check embedding
        // ---------------------------------------------

        console.log(
          "Embedding length:",
          embedding.length
        );


        // ---------------------------------------------
        // Save to MongoDB
        // ---------------------------------------------

        const savedChunk =
          await DocumentChunk.create({

            fileName:
              req.file.originalname,

            chunkNumber:
              i + 1,

            text:
              chunk,

            embedding:
              embedding

          });


        console.log(
          `Chunk ${i + 1} saved to MongoDB ✅`
        );


        // ---------------------------------------------
        // Store response data
        // ---------------------------------------------

        embeddedChunks.push({

          id:
            savedChunk._id,

          chunkNumber:
            i + 1,

          text:
            chunk,

          embedding:
            embedding

        });

      }


      // =================================================
      // 8. CLEANUP PDF PARSER
      // =================================================

      if (parser) {

        await parser.destroy();

      }


      // =================================================
      // 9. DELETE TEMPORARY UPLOADED FILE
      // =================================================

      if (
        fs.existsSync(req.file.path)
      ) {

        fs.unlinkSync(
          req.file.path
        );

      }


      // =================================================
      // 10. SUCCESS RESPONSE
      // =================================================

      console.log(
        "\n======================================"
      );

      console.log(
        "PDF PROCESSING COMPLETED ✅"
      );

      console.log(
        "======================================"
      );


      res.status(200).json({

        message:
          "PDF processed and saved successfully",

        fileName:
          req.file.originalname,

        textLength:
          extractedText.length,

        totalChunks:
          embeddedChunks.length,

        chunks:
          embeddedChunks

      });


    } catch (error) {


      // =================================================
      // ERROR HANDLING
      // =================================================

      console.error(
        "\n======================================"
      );

      console.error(
        "PDF PROCESSING ERROR ❌"
      );

      console.error(
        "======================================"
      );

      console.error(
        error
      );


      // Cleanup parser if something failed

      if (parser) {

        try {

          await parser.destroy();

        } catch (cleanupError) {

          console.error(
            "Parser cleanup error:",
            cleanupError.message
          );

        }

      }


      // Cleanup uploaded file

      if (
        req.file &&
        fs.existsSync(req.file.path)
      ) {

        try {

          fs.unlinkSync(
            req.file.path
          );

        } catch (fileError) {

          console.error(
            "File cleanup error:",
            fileError.message
          );

        }

      }


      res.status(500).json({

        message:
          "Failed to process PDF",

        error:
          error.message

      });

    }

  }
);


module.exports = router;