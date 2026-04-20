from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import os
import git
import shutil

from ingest import load_code_files, split_code
from rag_pipeline import create_vector_store, get_qa_chain
from langchain_core.documents import Document

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = "../data/codebase"

vectorstore = None
qa_chain = None


@app.post("/upload/")
async def upload_file(file: UploadFile = File(...)):
    global vectorstore, qa_chain

    os.makedirs(DATA_PATH, exist_ok=True)
    path = os.path.join(DATA_PATH, file.filename)

    with open(path, "wb") as f:
        f.write(await file.read())

    docs = split_code(load_code_files(DATA_PATH))

    vectorstore = create_vector_store(docs)
    qa_chain = get_qa_chain(vectorstore)

    return {"message": "File processed"}


@app.post("/upload-github/")
def upload_github(repo_url: str):
    global vectorstore, qa_chain

    repo_path = "../data/codebase/repo"

    if os.path.exists(repo_path):
        shutil.rmtree(repo_path)

    git.Repo.clone_from(repo_url, repo_path)

    docs = split_code(load_code_files(repo_path))

    vectorstore = create_vector_store(docs)
    qa_chain = get_qa_chain(vectorstore)

    return {"message": "Repo processed"}


@app.post("/paste-code/")
def paste_code(code: str):
    global vectorstore, qa_chain

    docs = [Document(page_content=code, metadata={"source": "pasted"})]
    docs = split_code(docs)

    vectorstore = create_vector_store(docs)
    qa_chain = get_qa_chain(vectorstore)

    return {"message": "Code processed"}


@app.get("/ask/")
def ask(q: str):
    if qa_chain is None:
        return {"error": "Upload something first"}

    return qa_chain(q)