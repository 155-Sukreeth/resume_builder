from pydantic import BaseModel
from typing import Dict, Any, List, Optional

class ResumeData(BaseModel):
    photo: Optional[str] = ""
    name: Optional[str] = ""
    title: Optional[str] = ""
    phone: Optional[str] = ""
    email: Optional[str] = ""
    linkedin: Optional[str] = ""
    github: Optional[str] = ""
    location: Optional[str] = ""
    summary: Optional[str] = ""
    skills: Optional[str] = ""
    primary_color: Optional[str] = "#0A5B5A"
    accent_color: Optional[str] = "#1abfbf"
    sections: Dict[str, List[Dict[str, Any]]] = {}
