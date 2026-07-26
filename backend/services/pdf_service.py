import os
import uuid
from playwright.sync_api import sync_playwright
from backend.core.config import EXPORTS_DIR

def generate_pdf(html_content: str) -> str:
    if not os.path.exists(EXPORTS_DIR):
        os.makedirs(EXPORTS_DIR)
        
    pdf_filename = os.path.join(EXPORTS_DIR, f"resume_{uuid.uuid4().hex[:8]}.pdf")
    
    # Save temporary HTML file inside frontend directory so relative vendor paths resolve offline
    frontend_dir = os.path.abspath("frontend")
    temp_html_path = os.path.join(frontend_dir, f"temp_{uuid.uuid4().hex[:8]}.html")
    
    try:
        with open(temp_html_path, "w", encoding="utf-8") as f:
            f.write(html_content)
            
        file_url = f"file:///{os.path.abspath(temp_html_path).replace('\\', '/')}"

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            
            page.goto(file_url, wait_until="domcontentloaded")
                
            try:
                page.evaluate("document.fonts.ready")
            except Exception:
                pass
                
            page.wait_for_timeout(200)
            page.emulate_media(media="screen")
            page.pdf(path=pdf_filename, print_background=True, prefer_css_page_size=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            browser.close()
    finally:
        if os.path.exists(temp_html_path):
            try:
                os.remove(temp_html_path)
            except Exception:
                pass
        
    return pdf_filename
