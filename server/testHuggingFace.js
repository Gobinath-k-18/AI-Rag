require("dotenv").config();

const { InferenceClient } = require("@huggingface/inference");

const hf = new InferenceClient(
  process.env.HF_TOKEN
);

async function testHuggingFace() {
  try {

    const result = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: "Employees get 18 days of annual leave."
    });

    console.log("Embedding created successfully!");

    console.log("Embedding:");

    console.log(result);

  } catch (error) {

    console.error("Hugging Face Error:");

    console.error(error.message);

  }
}

testHuggingFace();