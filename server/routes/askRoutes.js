const express = require("express");
const { InferenceClient } = require("@huggingface/inference");
const Groq = require("groq-sdk");

const DocumentChunk = require("../models/DocumentChunk");

require("dotenv").config();

const router = express.Router();


// =====================================================
// HUGGING FACE
// =====================================================

const hf = new InferenceClient(
  process.env.HF_TOKEN
);


// =====================================================
// GROQ
// =====================================================

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});


// =====================================================
// EMBEDDING MODEL
// =====================================================

const EMBEDDING_MODEL =
  "sentence-transformers/all-MiniLM-L6-v2";


// =====================================================
// GROQ MODEL
// =====================================================

const GROQ_MODEL =
  "openai/gpt-oss-20b";


// =====================================================
// CREATE EMBEDDING
// =====================================================

async function createQueryEmbedding(question) {

  const result =
    await hf.featureExtraction({

      model: EMBEDDING_MODEL,

      inputs: question

    });

  return result;
}


// =====================================================
// ASK API
// =====================================================

router.post(
  "/ask",

  async (req, res) => {

    try {

      // =================================================
      // 1. GET QUESTION
      // =================================================

      const { question } = req.body;


      console.log("\n=================================");
      console.log("RAG QUESTION");
      console.log("=================================");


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
      // 4. MONGODB VECTOR SEARCH
      // =================================================

      console.log(
        "\nSearching MongoDB..."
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
          // GET REQUIRED FIELDS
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


      console.log(
        "Vector search completed ✅"
      );


      console.log(
        "Chunks found:",
        results.length
      );


      // =================================================
      // 5. CHECK RESULTS
      // =================================================

      if (results.length === 0) {

        return res.status(200).json({

          question,

          answer:
            "I could not find relevant information in the document.",

          sources: []

        });

      }


      // =================================================
      // 6. CREATE CONTEXT
      // =================================================

      const context =
        results
          .map(
            (result, index) => {

              return `
Source ${index + 1}

File:
${result.fileName}

Chunk:
${result.chunkNumber}

Content:
${result.text}
`;

            }
          )
          .join("\n-------------------\n");


      console.log(
        "\nContext created:"
      );

      console.log(
        context
      );


      // =================================================
      // 7. SEND QUESTION + CONTEXT TO GROQ
      // =================================================

      console.log(
        "\nSending context to Groq..."
      );


      const completion =
        await groq.chat.completions.create({

          model:
            GROQ_MODEL,

          messages: [

            {
              role: "system",

              content:
                `You are a helpful AI assistant.

Answer the user's question using ONLY the information provided in the document context.

If the answer cannot be found in the context, say:
"I could not find that information in the document."

Do not make up information.

Keep the answer clear and concise.`
            },


            {
              role: "user",

              content:
                `Document Context:

${context}


User Question:

${question}


Answer based only on the document context.`
            }

          ],

          temperature:
            0.2

        });


      // =================================================
      // 8. GET AI ANSWER
      // =================================================

      const answer =
        completion
          .choices[0]
          .message
          .content;


      console.log(
        "\nGroq answer received ✅"
      );


      console.log(
        "Answer:",
        answer
      );


      // =================================================
      // 9. SEND RESPONSE
      // =================================================

      res.status(200).json({

        question,

        answer,

        sources:
          results.map(
            result => ({

              fileName:
                result.fileName,

              chunkNumber:
                result.chunkNumber,

              score:
                result.score

            })
          )

      });


    } catch (error) {


      // =================================================
      // ERROR
      // =================================================

      console.error(
        "\n================================="
      );

      console.error(
        "RAG ERROR ❌"
      );

      console.error(
        "================================="
      );


      console.error(
        error
      );


      res.status(500).json({

        message:
          "RAG request failed",

        error:
          error.message

      });

    }

  }
);


module.exports = router;