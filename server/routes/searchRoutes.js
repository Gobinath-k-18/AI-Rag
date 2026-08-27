const express = require("express");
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
// EMBEDDING MODEL
// =====================================================

const EMBEDDING_MODEL =
  "sentence-transformers/all-MiniLM-L6-v2";


// =====================================================
// CREATE EMBEDDING FOR USER QUESTION
// =====================================================

async function createQueryEmbedding(question) {

  const result = await hf.featureExtraction({

    model: EMBEDDING_MODEL,

    inputs: question

  });

  return result;
}


// =====================================================
// VECTOR SEARCH API
// =====================================================

router.post(
  "/search",

  async (req, res) => {

    try {

      // =================================================
      // 1. GET QUESTION
      // =================================================

      const { question } = req.body;


      console.log("\n==============================");

      console.log(
        "VECTOR SEARCH REQUEST"
      );

      console.log("==============================");


      console.log(
        "Question:",
        question
      );


      // =================================================
      // 2. VALIDATE QUESTION
      // =================================================

      if (
        !question ||
        typeof question !== "string" ||
        question.trim().length === 0
      ) {

        return res.status(400).json({

          message:
            "Question is required"

        });

      }


      // =================================================
      // 3. CREATE QUESTION EMBEDDING
      // =================================================

      console.log(
        "\nCreating question embedding..."
      );


      const queryEmbedding =
        await createQueryEmbedding(
          question
        );


      console.log(
        "Question embedding created ✅"
      );


      console.log(
        "Embedding length:",
        queryEmbedding.length
      );


      // =================================================
      // 4. VECTOR SEARCH
      // =================================================

      console.log(
        "\nSearching MongoDB Vector Search..."
      );


      const results =
        await DocumentChunk.aggregate([

          {
            $vectorSearch: {

              index:
                "autoembed_index",

              path:
                "embedding",

              queryVector:
                queryEmbedding,

              numCandidates:
                20,

              limit:
                5

            }
          },


          // =============================================
          // 5. RETURN REQUIRED FIELDS
          // =============================================

          {
            $project: {

              _id: 1,

              fileName: 1,

              chunkNumber: 1,

              text: 1,

              score: {
                $meta:
                  "vectorSearchScore"
              }

            }
          }

        ]);


      // =================================================
      // 6. PRINT RESULTS
      // =================================================

      console.log(
        "\nSearch completed ✅"
      );


      console.log(
        "Results found:",
        results.length
      );


      results.forEach(
        (result, index) => {

          console.log(
            `\nResult ${index + 1}`
          );

          console.log(
            "Chunk:",
            result.chunkNumber
          );

          console.log(
            "Score:",
            result.score
          );

          console.log(
            "Text:",
            result.text
          );

        }
      );


      // =================================================
      // 7. SEND RESPONSE
      // =================================================

      res.status(200).json({

        question:
          question,

        totalResults:
          results.length,

        results:
          results

      });


    } catch (error) {


      // =================================================
      // ERROR
      // =================================================

      console.error(
        "\n=============================="
      );

      console.error(
        "VECTOR SEARCH ERROR ❌"
      );

      console.error(
        "=============================="
      );

      console.error(
        error
      );


      res.status(500).json({

        message:
          "Vector search failed",

        error:
          error.message

      });

    }

  }
);


module.exports = router;