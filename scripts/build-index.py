"""Embeds the site's own copy and writes src/content/index.json for "Search this page".

Uses the BM25 and dense search from github.com/Ketanbhangale21/hybrid-vs-vector-retrieval, so run it in that repo's environment:
    ../hybrid-vs-vector-retrieval/.venv/bin/python scripts/build-index.py
Run it again whenever src/content/site.ts changes; tests/index.test.ts fails until you do.
"""

import json
import re
import subprocess
from pathlib import Path

import numpy as np
from hybrid_vs_vector_retrieval.pipeline import MODEL, MODEL_REVISION, QUERY_PREFIX
from hybrid_vs_vector_retrieval.retrieve import bm25_search, dense_search
from sentence_transformers import SentenceTransformer
from sklearn.manifold import TSNE

ROOT = Path(__file__).resolve().parent.parent
JS = """
const site = await import("./src/content/site.ts");
const { toPassages } = await import("./src/lib/passages.ts");
console.log(JSON.stringify({ passages: toPassages(site), questions: site.searchQuestions }));
"""

src = json.loads(subprocess.run(["node", "--input-type=module", "-e", JS], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
passages, questions = src["passages"], src["questions"]
corpus = {p["id"]: p["text"] for p in passages}
queries = {str(i): q for i, q in enumerate(questions)}
# Every distinct word in the copy becomes one of the small background points.
words = sorted({w.lower() for t in corpus.values() for w in re.findall(r"[A-Za-z][A-Za-z\-]{3,}", t)})

model = SentenceTransformer(MODEL, revision=MODEL_REVISION, device="cpu")
embed = lambda texts: np.asarray(model.encode(texts, normalize_embeddings=True), dtype=np.float32)
docs, qs, ws = embed(list(corpus.values())), embed([QUERY_PREFIX + q for q in questions]), embed(words)

bm25 = bm25_search(corpus, queries)
dense = dense_search(list(corpus), docs, list(queries), qs)


def layout(x: np.ndarray, perplexity: float) -> np.ndarray:
    y = TSNE(n_components=3, perplexity=perplexity, metric="cosine", init="pca", random_state=0).fit_transform(x)
    y -= y.mean(axis=0)
    return y / np.percentile(np.linalg.norm(y, axis=1), 95)


# Questions are laid out together with the passages, so each lands near what it is about.
pos = layout(np.vstack([docs, qs]), 8)
dust = layout(ws, 25) * 1.5
rnd = lambda a: [round(float(v), 3) for v in a]
top = lambda run, n=6: [[d, round(s, 3)] for d, s in list(run.items())[:n]]

out = {
    "model": MODEL,
    "passages": [{**p, "pos": rnd(pos[i])} for i, p in enumerate(passages)],
    "words": [rnd(v) for v in dust],
    "questions": [
        {"text": q, "pos": rnd(pos[len(passages) + i]), "bm25": top(bm25[str(i)], 100), "dense": top(dense[str(i)], 100)} for i, q in enumerate(questions)
    ],
}
(ROOT / "src/content/index.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(passages), "passages,", len(words), "words")
for i, q in enumerate(questions):
    print("\n" + q)
    for name, run in (("bm25", bm25), ("dense", dense)):
        print("  " + name, [(d, round(s, 2), corpus[d][:60]) for d, s in list(run[str(i)].items())[:4]])
