import { useState } from "react";
import axios from "axios";

function App() {
  // =====================================================
  // CHAT STATES
  // =====================================================

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  // =====================================================
  // PDF UPLOAD STATES
  // =====================================================

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");


  // =====================================================
  // UPLOAD PDF
  // =====================================================

  const uploadPDF = async () => {
    if (!file) {
      setUploadMessage("Please select a PDF first.");
      return;
    }

    try {
      setUploading(true);
      setUploadMessage("");

      const formData = new FormData();

      formData.append("pdf", file);

      const response = await axios.post(
        "http://localhost:5000/api/documents/upload",
        formData
      );

      setUploadMessage(
        response.data.message ||
        "PDF uploaded successfully ✅"
      );

      // Clear selected file after successful upload
      setFile(null);

    } catch (error) {
      console.error("PDF upload error:", error);

      setUploadMessage(
        error.response?.data?.message ||
        "PDF upload failed ❌"
      );

    } finally {
      setUploading(false);
    }
  };


  // =====================================================
  // ASK AI
  // =====================================================

  const askAI = async () => {
    if (!question.trim() || loading) {
      return;
    }

    const userQuestion = question.trim();

    // Add user's question to chat
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userQuestion
      }
    ]);

    // Clear input
    setQuestion("");

    // Start loading
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/ask",
        {
          question: userQuestion
        }
      );

      // Add AI response
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.data.answer,
          sources: response.data.sources || []
        }
      ]);

    } catch (error) {
      console.error("AI error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, something went wrong. Please try again."
        }
      ]);

    } finally {
      setLoading(false);
    }
  };


  // =====================================================
  // ENTER KEY
  // =====================================================

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();

      askAI();
    }
  };


  // =====================================================
  // CLEAR CHAT
  // =====================================================

  const clearChat = () => {
    setMessages([]);
  };


  // =====================================================
  // UI
  // =====================================================

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f5f5",
        padding: "30px",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif"
      }}
    >

      <div
        style={{
          maxWidth: "850px",
          margin: "0 auto",
          background: "white",
          borderRadius: "12px",
          overflow: "hidden",
          minHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 2px 10px rgba(0,0,0,0.08)"
        }}
      >

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid #ddd"
          }}
        >

          <h1 style={{ margin: 0 }}>
            🤖 AI Document Chat
          </h1>

          <p style={{ marginBottom: 0 }}>
            Upload a PDF and ask questions about it.
          </p>

        </div>


        {/* =================================================
            PDF UPLOAD
        ================================================= */}

        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid #ddd",
            background: "#fafafa"
          }}
        >

          <h3>
            📄 Upload Document
          </h3>


          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => {

              const selectedFile =
                e.target.files[0];

              if (
                selectedFile &&
                selectedFile.type !== "application/pdf"
              ) {

                setFile(null);

                setUploadMessage(
                  "Please select a PDF file only."
                );

                return;
              }

              setFile(selectedFile || null);

              setUploadMessage("");

            }}
          />


          <button
            onClick={uploadPDF}
            disabled={
              uploading ||
              !file
            }
            style={{
              marginLeft: "10px",
              padding: "9px 16px",
              cursor:
                uploading || !file
                  ? "not-allowed"
                  : "pointer"
            }}
          >

            {uploading
              ? "Uploading..."
              : "Upload PDF"
            }

          </button>


          {file && (

            <p>
              Selected file:{" "}
              <strong>
                {file.name}
              </strong>
            </p>

          )}


          {uploadMessage && (

            <p>
              {uploadMessage}
            </p>

          )}

        </div>


        {/* =================================================
            CHAT AREA
        ================================================= */}

        <div
          style={{
            flex: 1,
            padding: "20px",
            overflowY: "auto"
          }}
        >

          {messages.length === 0 && (

            <div
              style={{
                textAlign: "center",
                marginTop: "100px"
              }}
            >

              <h2>
                📚 Ask your document
              </h2>

              <p>
                Upload a PDF and ask questions
                about its content.
              </p>

            </div>

          )}


          {/* =================================================
              MESSAGES
          ================================================= */}

          {messages.map(
            (message, index) => (

              <div
                key={index}
                style={{
                  marginBottom: "20px",
                  padding: "15px",
                  borderRadius: "8px",
                  background:
                    message.role === "user"
                      ? "#eeeeee"
                      : "#f8f8f8"
                }}
              >

                <strong>

                  {message.role === "user"
                    ? "You"
                    : "🤖 AI"
                  }

                </strong>


                <p
                  style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: "1.6"
                  }}
                >

                  {message.content}

                </p>


                {/* =================================================
                    SOURCES
                ================================================= */}

                {message.sources &&
                  message.sources.length > 0 && (

                    <div
                      style={{
                        marginTop: "10px",
                        paddingTop: "10px",
                        borderTop: "1px solid #ddd"
                      }}
                    >

                      <strong>
                        📚 Sources
                      </strong>


                      {message.sources.map(
                        (source, sourceIndex) => (

                          <div
                            key={sourceIndex}
                            style={{
                              marginTop: "5px"
                            }}
                          >

                            <small>

                              {source.fileName}
                              {" — "}
                              Chunk{" "}
                              {source.chunkNumber}

                            </small>

                          </div>

                        )
                      )}

                    </div>

                  )}

              </div>

            )
          )}


          {/* =================================================
              LOADING
          ================================================= */}

          {loading && (

            <div
              style={{
                padding: "15px",
                marginBottom: "10px"
              }}
            >

              🤖 AI is thinking...

            </div>

          )}

        </div>


        {/* =================================================
            INPUT AREA
        ================================================= */}

        <div
          style={{
            padding: "20px",
            borderTop: "1px solid #ddd"
          }}
        >

          <div
            style={{
              display: "flex",
              gap: "10px"
            }}
          >

            <textarea

              value={question}

              onChange={(e) =>
                setQuestion(e.target.value)
              }

              onKeyDown={handleKeyDown}

              placeholder="Ask something about your document..."

              rows="2"

              style={{
                flex: 1,
                padding: "12px",
                fontSize: "16px",
                resize: "none",
                border: "1px solid #ccc",
                borderRadius: "6px",
                boxSizing: "border-box"
              }}

            />


            <button

              onClick={askAI}

              disabled={
                loading ||
                !question.trim()
              }

              style={{
                padding: "0 20px",
                fontSize: "18px",
                cursor:
                  loading || !question.trim()
                    ? "not-allowed"
                    : "pointer"
              }}

            >

              {loading
                ? "..."
                : "➤"
              }

            </button>

          </div>


          {/* =================================================
              CLEAR CHAT
          ================================================= */}

          {messages.length > 0 && (

            <button
              onClick={clearChat}
              style={{
                marginTop: "10px",
                padding: "7px 12px",
                cursor: "pointer"
              }}
            >

              Clear Chat

            </button>

          )}

        </div>

      </div>

    </div>
  );
}

export default App;