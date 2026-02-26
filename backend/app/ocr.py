def ocr_pdf_to_text(filepath: str) -> str:
    """
    Optional OCR fallback for scanned PDFs.
    Requires: pip install pytesseract pdf2image pillow
    And Tesseract installed on the host OS.
    Returns "" safely if dependencies are missing.
    """
    try:
        import pytesseract
        from pdf2image import convert_from_path
    except Exception:
        return ""

    try:
        images = convert_from_path(filepath)
        texts = []
        for img in images[:10]:  # limit to first 10 pages
            texts.append(pytesseract.image_to_string(img))
        return "\n".join(texts).strip()
    except Exception:
        return ""
