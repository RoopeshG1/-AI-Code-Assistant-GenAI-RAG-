import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [chat, setChat] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const [file, setFile] = useState(null);
  const [repo, setRepo] = useState("");
  const [code, setCode] = useState("");

  const [sourceType, setSourceType] = useState("");

  const chatEndRef = useRef(null);

  // 🔥 Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  // Upload file
  const uploadFile = async () => {
    if (!file) return alert("Select file");

    const formData = new FormData();
    formData.append("file", file);

    await axios.post("http://127.0.0.1:8000/upload/", formData);
    setSourceType("📄 Uploaded File");
    alert("File uploaded ✅");
  };

  // GitHub repo
  const uploadRepo = async () => {
    if (!repo) return alert("Enter repo URL");

    await axios.post("http://127.0.0.1:8000/upload-github/", null, {
      params: { repo_url: repo }
    });

    setSourceType("🔗 GitHub Repo");
    alert("Repo loaded ✅");
  };

  // Paste code
  const analyzeCode = async () => {
    if (!code) return alert("Paste code first");

    await axios.post("http://127.0.0.1:8000/paste-code/", null, {
      params: { code }
    });

    setSourceType("📝 Pasted Code");
    alert("Code processed ✅");
  };

  // Ask question
  const ask = async () => {
    if (!question) return;

    const tempChat = [
      ...chat,
      {
        q: question,
        a: "loading",
        type: sourceType || "Unknown"
      }
    ];

    setChat(tempChat);
    setQuestion("");
    setLoading(true);

    try {
      const res = await axios.get(
        `http://127.0.0.1:8000/ask/?q=${question}`
      );

      tempChat[tempChat.length - 1] = {
        q: question,
        a: res.data.answer,
        sources: res.data.sources,
        type: sourceType || "Unknown"
      };

      setChat([...tempChat]);
    } catch {
      tempChat[tempChat.length - 1].a = "Error fetching response";
      setChat([...tempChat]);
    }

    setLoading(false);
  };

  return (
    <div className="app">
      <h1>💻 Code Assistant</h1>

      <div className="split">

        {/* LEFT PANEL */}
        <div className="left">

          {/* Upload + GitHub */}
          <div className="top-inputs">
            <input type="file" onChange={(e) => setFile(e.target.files[0])} />
            <button onClick={uploadFile}>Upload</button>

            <input
              placeholder="GitHub Repo URL"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
            />
            <button onClick={uploadRepo}>Load Repo</button>
          </div>

          <h3>Ask Question</h3>

          {/* CHAT */}
          <div className="chat">
            {chat.map((c, i) => (
              <div key={i} className="chat-card">

                {/* Question */}
                <div className="bubble user">💬 {c.q}</div>

                {/* Answer */}
                <div className="bubble ai">

                  <div className="source-tag">{c.type}</div>

                  {/* Loading */}
                  {c.a === "loading" ? (
                    <div className="thinking">🤖 Thinking...</div>
                  ) : typeof c.a === "string" ? (
                    <p>{c.a}</p>
                  ) : (
                    <>
                      <h4>📌 Explanation</h4>
                      <ul>
                        {c.a?.explanation?.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>

                      <h4>🐛 Bugs</h4>
                      <ul>
                        {c.a?.bugs?.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>

                      <h4>⚡ Improvements</h4>
                      <ul>
                        {c.a?.improvements?.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>

                      {/* Fixed Code */}
                      <h4>🛠 Fixed Code</h4>
                      <div className="code-container">
                        <button
                          className="copy-btn"
                          onClick={() =>
                            navigator.clipboard.writeText(c.a?.fixed_code)
                          }
                        >
                          📋 Copy
                        </button>

                        <pre className="code-block">
                          {c.a?.fixed_code || "No code generated"}
                        </pre>
                      </div>
                    </>
                  )}

                  <small>📂 {c.sources?.join(", ")}</small>
                </div>

              </div>
            ))}
            <div ref={chatEndRef}></div>
          </div>

          {/* Ask box */}
          <div className="ask-bottom">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask something..."
              onKeyDown={(e) => {
                if (e.key === "Enter") ask();
              }}
            />
            <button onClick={ask} disabled={loading}>
              {loading ? "Thinking..." : "Ask"}
            </button>
          </div>

        </div>

        {/* RIGHT PANEL */}
        <div className="right">
          <h3>Paste Code</h3>

          <textarea
            placeholder="Paste your code here..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />

          <button onClick={analyzeCode}>Analyze Code</button>
        </div>

      </div>
    </div>
  );
}

export default App;