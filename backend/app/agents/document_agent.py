import io
import math
import re
from collections import Counter
from typing import Dict, List, Tuple


STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "can", "will", "into", "their", "they",
    "them", "which", "when", "where", "what", "how", "why", "who", "also", "such",
    "than", "then", "there", "these", "those", "been", "being", "about", "each",
    "other", "more", "most", "some", "only", "very", "used", "using", "between",
    "through", "during", "before", "after", "above", "below", "under", "over",
}


class DocumentProcessingAgent:
    """
    Extracts text from PDF and DOCX files, splits content into semantic chunks,
    extracts key concepts, and provides TF-IDF cosine retrieval for RAG.
    """

    def extract_text_from_bytes(self, filename: str, data: bytes) -> str:
        lower = filename.lower()
        if lower.endswith(".pdf"):
            return self._extract_pdf(data)
        if lower.endswith(".docx"):
            return self._extract_docx(data)
        if lower.endswith((".txt", ".md")):
            return data.decode("utf-8", errors="ignore")
        raise ValueError("Unsupported file format. Please upload PDF, DOCX, TXT, or MD.")

    def _extract_pdf(self, data: bytes) -> str:
        try:
            import fitz  # PyMuPDF

            doc = fitz.open(stream=data, filetype="pdf")
            pages = [page.get_text("text") for page in doc]
            text = "\n\n".join(p.strip() for p in pages if p.strip())
            if not text.strip():
                raise ValueError("No selectable text found in PDF.")
            return text
        except ImportError as exc:
            raise RuntimeError("PyMuPDF (pymupdf) is required for PDF extraction.") from exc

    def _extract_docx(self, data: bytes) -> str:
        try:
            from docx import Document

            doc = Document(io.BytesIO(data))
            paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            text = "\n\n".join(paragraphs)
            if not text.strip():
                raise ValueError("The DOCX file appears to be empty.")
            return text
        except ImportError as exc:
            raise RuntimeError("python-docx is required for DOCX extraction.") from exc

    def chunk_text(self, text: str, chunk_size: int = 750, overlap: int = 120) -> List[Dict[str, str]]:
        cleaned = re.sub(r"\r\n?", "\n", text).strip()
        paragraphs = [p.strip() for p in re.split(r"\n{2,}", cleaned) if p.strip()]
        chunks: List[Dict[str, str]] = []
        current = ""
        idx = 0

        for para in paragraphs:
            if len(current) + len(para) + 2 <= chunk_size:
                current = f"{current}\n\n{para}".strip()
            else:
                if current:
                    chunks.append({"id": f"chunk_{idx}", "text": current})
                    idx += 1
                    tail = current[-overlap:] if len(current) > overlap else current
                    current = f"{tail}\n\n{para}".strip()
                else:
                    # Single long paragraph
                    for start in range(0, len(para), chunk_size - overlap):
                        piece = para[start : start + chunk_size]
                        chunks.append({"id": f"chunk_{idx}", "text": piece})
                        idx += 1
                    current = ""
        if current:
            chunks.append({"id": f"chunk_{idx}", "text": current})
        return chunks

    def extract_concepts(self, text: str, max_concepts: int = 10) -> List[str]:
        # Capture capitalized technical phrases and frequent domain terms
        phrases = re.findall(r"\b([A-Z][a-zA-Z0-9+-]+(?:\s+[A-Z][a-zA-Z0-9+-]+){0,2})\b", text)
        phrase_counts = Counter(p.strip() for p in phrases if len(p.strip()) > 2 and p.lower() not in STOPWORDS)

        words = re.findall(r"\b[a-zA-Z][a-zA-Z0-9_-]{3,}\b", text.lower())
        word_counts = Counter(w for w in words if w not in STOPWORDS)

        concepts: List[str] = []
        seen_lower = set()
        for phrase, _ in phrase_counts.most_common(max_concepts * 2):
            low = phrase.lower()
            if low not in seen_lower:
                concepts.append(phrase)
                seen_lower.add(low)
            if len(concepts) >= max_concepts:
                return concepts

        for word, _ in word_counts.most_common(max_concepts * 2):
            if word not in seen_lower:
                concepts.append(word.title())
                seen_lower.add(word)
            if len(concepts) >= max_concepts:
                break
        return concepts

    def retrieve_relevant_chunks(self, query: str, chunks: List[Dict[str, str]], top_k: int = 3) -> List[str]:
        if not chunks:
            return []
        query_tokens = self._tokenize(query)
        if not query_tokens:
            return [c["text"] for c in chunks[:top_k]]

        doc_tokens = [self._tokenize(c["text"]) for c in chunks]
        df = Counter()
        for tokens in doc_tokens:
            for t in set(tokens):
                df[t] += 1

        n_docs = len(chunks)
        scored: List[Tuple[float, str]] = []
        q_counts = Counter(query_tokens)

        for chunk, tokens in zip(chunks, doc_tokens):
            if not tokens:
                continue
            d_counts = Counter(tokens)
            score = 0.0
            for term, q_tf in q_counts.items():
                if term in d_counts:
                    idf = math.log((n_docs + 1) / (df[term] + 1)) + 1.0
                    score += (q_tf * idf) * (d_counts[term] * idf)
            norm = math.sqrt(len(tokens)) * math.sqrt(len(query_tokens))
            scored.append((score / norm if norm else 0.0, chunk["text"]))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [text for _, text in scored[:top_k]]

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        return [t for t in re.findall(r"[a-zA-Z0-9]+", text.lower()) if len(t) > 2 and t not in STOPWORDS]


document_agent = DocumentProcessingAgent()

