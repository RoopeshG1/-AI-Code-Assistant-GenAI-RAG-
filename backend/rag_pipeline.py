from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_ollama import OllamaLLM
import json
import re


def create_vector_store(docs):
    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )
    return FAISS.from_documents(docs, embeddings)


def clean_response(text):
    # remove ```json or ``` blocks
    text = re.sub(r"```.*?\n", "", text)
    text = text.replace("```", "")
    return text.strip()


def get_qa_chain(vectorstore):
    llm = OllamaLLM(model="mistral")
    retriever = vectorstore.as_retriever(search_kwargs={"k": 2})

    def query(q):
        docs = retriever.invoke(q)

        if not docs:
            return {
                "answer": {
                    "explanation": ["No relevant data found"],
                    "bugs": [],
                    "improvements": [],
                    "fixed_code": ""
                },
                "sources": []
            }

        context = "\n\n".join(
            [f"{doc.metadata['source']}:\n{doc.page_content}" for doc in docs]
        )

        prompt = f"""
You are a senior software engineer.

Analyze the given code and respond ONLY in VALID JSON.

STRICT FORMAT:
{{
  "explanation": ["point1"],
  "bugs": ["bug1"],
  "improvements": ["imp1"],
  "fixed_code": "full corrected code as string"
}}

Rules:
- Return ONLY JSON
- Do NOT include markdown (no ``` blocks)
- Escape all quotes properly
- fixed_code must be complete working code

Context:
{context}

Question:
{q}
"""

        response = llm.invoke(prompt)

        # 🔥 Clean response
        cleaned = clean_response(response)

        # 🔥 Safe parsing
        try:
            parsed = json.loads(cleaned)
        except Exception as e:
            print("JSON ERROR:", e)
            parsed = {
                "explanation": [cleaned],
                "bugs": [],
                "improvements": [],
                "fixed_code": ""
            }

        # 🔥 Ensure all keys exist
        parsed.setdefault("explanation", [])
        parsed.setdefault("bugs", [])
        parsed.setdefault("improvements", [])
        parsed.setdefault("fixed_code", "")

        return {
            "answer": parsed,
            "sources": list(set([doc.metadata["source"] for doc in docs]))
        }

    return query