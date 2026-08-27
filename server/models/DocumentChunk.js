const mongoose = require("mongoose");

const documentChunkSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true
    },

    chunkNumber: {
      type: Number,
      required: true
    },

    text: {
      type: String,
      required: true
    },

    embedding: {
      type: [Number],
      required: true
    }
  },
  {
    timestamps: true
  }
);

const DocumentChunk = mongoose.model(
  "DocumentChunk",
  documentChunkSchema
);

module.exports = DocumentChunk;