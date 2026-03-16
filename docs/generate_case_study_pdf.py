from __future__ import annotations

from pathlib import Path
from typing import List

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer


ROOT = Path(__file__).resolve().parent
SOURCE_MD = ROOT / "case-study-insightos.md"
OUTPUT_PDF = ROOT / "InsightOS-Case-Study.pdf"


def build_styles():
    base = getSampleStyleSheet()

    title = ParagraphStyle(
        "CaseTitle",
        parent=base["Title"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#0B1F3A"),
        spaceAfter=10,
    )

    subtitle = ParagraphStyle(
        "CaseSubtitle",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#4A5A70"),
        spaceAfter=16,
    )

    h2 = ParagraphStyle(
        "CaseH2",
        parent=base["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#0B1F3A"),
        spaceBefore=10,
        spaceAfter=5,
    )

    h3 = ParagraphStyle(
        "CaseH3",
        parent=base["Heading3"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        leading=15,
        textColor=colors.HexColor("#123457"),
        spaceBefore=7,
        spaceAfter=3,
    )

    body = ParagraphStyle(
        "CaseBody",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=10.5,
        leading=15,
        alignment=TA_JUSTIFY,
        textColor=colors.HexColor("#1B2430"),
        spaceAfter=5,
    )

    divider = ParagraphStyle(
        "CaseDivider",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#6A7485"),
        spaceBefore=8,
        spaceAfter=8,
    )

    return {
        "title": title,
        "subtitle": subtitle,
        "h2": h2,
        "h3": h3,
        "body": body,
        "divider": divider,
    }


def clean_inline(text: str) -> str:
    return text.replace("`", "")


def flush_paragraph(buffer: List[str], story: List, styles) -> None:
    if not buffer:
        return
    paragraph = " ".join(line.strip() for line in buffer).strip()
    if paragraph:
        story.append(Paragraph(clean_inline(paragraph), styles["body"]))
    buffer.clear()


def flush_list(items: List[str], story: List, styles) -> None:
    if not items:
        return
    flow = []
    for item in items:
        flow.append(ListItem(Paragraph(clean_inline(item), styles["body"]), leftIndent=8))
    story.append(
        ListFlowable(
            flow,
            bulletType="bullet",
            start="circle",
            leftIndent=14,
            bulletFontName="Helvetica",
            bulletFontSize=9,
            bulletColor=colors.HexColor("#123457"),
            spaceAfter=3,
        )
    )
    items.clear()


def markdown_to_story(markdown_text: str, styles) -> List:
    story: List = []
    paragraph_buffer: List[str] = []
    list_buffer: List[str] = []

    for raw_line in markdown_text.splitlines():
        line = raw_line.rstrip()
        stripped = line.strip()

        if stripped == "---":
            flush_paragraph(paragraph_buffer, story, styles)
            flush_list(list_buffer, story, styles)
            story.append(Paragraph("Professional Project Case Study", styles["divider"]))
            continue

        if not stripped:
            flush_paragraph(paragraph_buffer, story, styles)
            flush_list(list_buffer, story, styles)
            story.append(Spacer(1, 2))
            continue

        if stripped.startswith("# "):
            flush_paragraph(paragraph_buffer, story, styles)
            flush_list(list_buffer, story, styles)
            story.append(Paragraph(clean_inline(stripped[2:].strip()), styles["title"]))
            story.append(Paragraph("InsightOS Platform", styles["subtitle"]))
            continue

        if stripped.startswith("## "):
            flush_paragraph(paragraph_buffer, story, styles)
            flush_list(list_buffer, story, styles)
            story.append(Paragraph(clean_inline(stripped[3:].strip()), styles["h2"]))
            continue

        if stripped.startswith("### "):
            flush_paragraph(paragraph_buffer, story, styles)
            flush_list(list_buffer, story, styles)
            story.append(Paragraph(clean_inline(stripped[4:].strip()), styles["h3"]))
            continue

        if stripped.startswith("- "):
            flush_paragraph(paragraph_buffer, story, styles)
            list_buffer.append(stripped[2:].strip())
            continue

        if ". " in stripped and stripped.split(". ", 1)[0].isdigit():
            flush_paragraph(paragraph_buffer, story, styles)
            list_buffer.append(stripped.split(". ", 1)[1].strip())
            continue

        paragraph_buffer.append(stripped)

    flush_paragraph(paragraph_buffer, story, styles)
    flush_list(list_buffer, story, styles)
    return story


def create_pdf() -> Path:
    if not SOURCE_MD.exists():
        raise FileNotFoundError(f"Source file not found: {SOURCE_MD}")

    styles = build_styles()
    markdown_text = SOURCE_MD.read_text(encoding="utf-8")
    story = markdown_to_story(markdown_text, styles)

    doc = SimpleDocTemplate(
        str(OUTPUT_PDF),
        pagesize=A4,
        leftMargin=22 * mm,
        rightMargin=22 * mm,
        topMargin=20 * mm,
        bottomMargin=18 * mm,
        title="InsightOS Case Study",
        author="InsightOS Team",
        subject="Project case study",
    )
    doc.build(story)
    return OUTPUT_PDF


if __name__ == "__main__":
    output = create_pdf()
    print(f"Generated: {output}")