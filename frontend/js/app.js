document.addEventListener('DOMContentLoaded', () => {
    let resumeData = {
        photo: '',
        name: '',
        title: '',
        phone: '',
        email: '',
        linkedin: '',
        location: '',
        summary: '',
        skills: '',
        sections: {
            experience: [],
            education: [],
            projects: [],
            certifications: [],
            achievements: []
        }
    };

    let activeMode = 'form'; // 'form' or 'json'
    let debounceTimer;

    // --- Tab Navigation Setup ---
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    const tabsBar = document.getElementById('form-tabs-container');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });

    // --- Skill Tag Manager ---
    const skillInputField = document.getElementById('skill-input-field');
    const skillTagsList = document.getElementById('skill-tags-list');
    const skillsHiddenInput = document.getElementById('skills');

    function renderSkillTags() {
        skillTagsList.innerHTML = '';
        const skillsArray = (resumeData.skills || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        skillsArray.forEach((skill, index) => {
            const pill = document.createElement('span');
            pill.className = 'skill-tag';
            pill.innerHTML = `${escapeHtml(skill)} <span class="remove-tag" data-index="${index}">&times;</span>`;
            skillTagsList.appendChild(pill);
        });

        skillsHiddenInput.value = resumeData.skills || '';
    }

    function addSkill(skillName) {
        const clean = skillName.trim();
        if (!clean) return;
        const currentSkills = (resumeData.skills || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        if (!currentSkills.includes(clean)) {
            currentSkills.push(clean);
            resumeData.skills = currentSkills.join(', ');
            renderSkillTags();
            triggerPreviewUpdate();
        }
    }

    function removeSkill(index) {
        const currentSkills = (resumeData.skills || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        if (index >= 0 && index < currentSkills.length) {
            currentSkills.splice(index, 1);
            resumeData.skills = currentSkills.join(', ');
            renderSkillTags();
            triggerPreviewUpdate();
        }
    }

    skillInputField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addSkill(skillInputField.value);
            skillInputField.value = '';
        } else if (e.key === 'Backspace' && skillInputField.value === '') {
            const currentSkills = (resumeData.skills || '')
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0);
            if (currentSkills.length > 0) {
                removeSkill(currentSkills.length - 1);
            }
        }
    });

    skillTagsList.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-tag')) {
            const index = parseInt(e.target.getAttribute('data-index'), 10);
            removeSkill(index);
        }
    });

    document.getElementById('skills-tags-container').addEventListener('click', (e) => {
        if (e.target !== skillInputField && !e.target.classList.contains('remove-tag')) {
            skillInputField.focus();
        }
    });

    // Load Draft on startup
    fetch('/api/draft')
        .then(res => res.json())
        .then(data => {
            if (data && Object.keys(data).length > 0) {
                resumeData = data;
            } else {
                fillSampleData(false);
            }
            populateForm();
            renderSkillTags();
            updateJsonView();
            triggerPreviewUpdate();
        })
        .catch(err => {
            console.log('No backend found or no draft exists.', err);
            fillSampleData(false);
            populateForm();
            renderSkillTags();
            updateJsonView();
            triggerPreviewUpdate();
        });

    // --- Mode Switcher Logic ---
    const formBtn = document.getElementById('mode-form-btn');
    const jsonBtn = document.getElementById('mode-json-btn');
    const formView = document.getElementById('form-editor-view');
    const jsonView = document.getElementById('json-editor-view');
    const jsonTextarea = document.getElementById('json-textarea');
    const jsonStatus = document.getElementById('json-status');

    formBtn.addEventListener('click', () => switchMode('form'));
    jsonBtn.addEventListener('click', () => switchMode('json'));

    function switchMode(mode) {
        activeMode = mode;
        if (mode === 'form') {
            formBtn.classList.add('active');
            jsonBtn.classList.remove('active');
            syncFromJsonToState();
            populateForm();
            renderSkillTags();
            tabsBar.style.display = 'flex';
            formView.style.display = 'block';
            jsonView.style.display = 'none';
        } else {
            jsonBtn.classList.add('active');
            formBtn.classList.remove('active');
            collectDynamicData();
            updateJsonView();
            tabsBar.style.display = 'none';
            formView.style.display = 'none';
            jsonView.style.display = 'block';
        }
    }

    function updateJsonView() {
        jsonTextarea.value = JSON.stringify(resumeData, null, 2);
        setJsonStatus(true);
    }

    function syncFromJsonToState() {
        try {
            const parsed = JSON.parse(jsonTextarea.value);
            resumeData = parsed;
            setJsonStatus(true);
            triggerPreviewUpdate();
            return true;
        } catch (e) {
            setJsonStatus(false, e.message);
            return false;
        }
    }

    function setJsonStatus(isValid, errorMsg = '') {
        if (isValid) {
            jsonStatus.className = 'json-status-badge valid';
            jsonStatus.innerHTML = '<i class="fa-solid fa-check-circle"></i> Valid JSON';
        } else {
            jsonStatus.className = 'json-status-badge invalid';
            jsonStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Invalid JSON`;
        }
    }

    jsonTextarea.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            syncFromJsonToState();
        }, 400);
    });

    document.getElementById('format-json-btn').addEventListener('click', () => {
        if (syncFromJsonToState()) {
            jsonTextarea.value = JSON.stringify(resumeData, null, 2);
        }
    });

    // --- Export & Import JSON ---
    const exportJsonBtn = document.getElementById('export-json-btn');
    const importJsonBtn = document.getElementById('import-json-btn');
    const jsonFileInput = document.getElementById('json-file-input');

    exportJsonBtn.addEventListener('click', () => {
        if (activeMode === 'form') collectDynamicData();
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(resumeData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `${(resumeData.name || 'resume').toLowerCase().replace(/\s+/g, '_')}_data.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    importJsonBtn.addEventListener('click', () => {
        jsonFileInput.click();
    });

    jsonFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const imported = JSON.parse(evt.target.result);
                resumeData = imported;
                populateForm();
                renderSkillTags();
                updateJsonView();
                triggerPreviewUpdate();
                alert('JSON Resume data imported successfully!');
            } catch (err) {
                alert('Error parsing JSON file: ' + err.message);
            }
        };
        reader.readAsText(file);
        jsonFileInput.value = '';
    });

    // --- Sample Data Loader ---
    document.getElementById('sample-data-btn').addEventListener('click', () => {
        fillSampleData(true);
        populateForm();
        renderSkillTags();
        updateJsonView();
        triggerPreviewUpdate();
    });

    function fillSampleData(overwrite = true) {
        if (!overwrite && resumeData.name) return;
        resumeData = {
            photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
            name: "Alex Morgan",
            title: "Senior Full Stack Engineer & Cloud Architect",
            phone: "+1 (555) 019-2834",
            email: "alex.morgan@example.com",
            linkedin: "linkedin.com/in/alexmorgan-dev",
            location: "San Francisco, CA",
            summary: "Innovative Senior Software Engineer with 7+ years of experience designing scalable microservices, cloud-native backend systems, and modern web applications. Passionate about system architecture, high-performance web APIs, and developer tooling.",
            skills: "Python, FastAPI, JavaScript, TypeScript, React, Node.js, Docker, Kubernetes, AWS, PostgreSQL, Redis, CI/CD, Git, GraphQL",
            sections: {
                experience: [
                    {
                        icon: "fa-solid fa-briefcase",
                        title: "Lead Full Stack Engineer",
                        subtitle: "TechCorp Innovations",
                        date: "01/2022 - Present",
                        location: "San Francisco, CA",
                        desc: "- Spearheaded transition to microservices architecture, reducing API latency by 45% across 2M daily active users.\n- Engineered real-time data streaming dashboard utilizing React, WebSockets, and Redis.\n- Mentored a team of 8 engineers and conducted technical code reviews.",
                        extra: "Tech Stack: React, Python/FastAPI, AWS ECS, PostgreSQL"
                    },
                    {
                        icon: "fa-solid fa-laptop-code",
                        title: "Senior Software Engineer",
                        subtitle: "CloudScale Systems",
                        date: "06/2019 - 12/2021",
                        location: "San Jose, CA",
                        desc: "- Architected automated CI/CD deployment pipelines cutting build times by 60%.\n- Developed high-throughput REST APIs handling over 500k requests per minute.",
                        extra: "Key Achievement: Top Engineering Contributor 2020"
                    }
                ],
                education: [
                    {
                        icon: "fa-solid fa-graduation-cap",
                        title: "B.S. in Computer Science",
                        subtitle: "Stanford University",
                        date: "2015 - 2019",
                        location: "Stanford, CA",
                        desc: "Focus on Distributed Systems & Artificial Intelligence. Dean's Honor Roll.",
                        extra: "GPA: 3.9 / 4.0"
                    }
                ],
                projects: [
                    {
                        icon: "fa-solid fa-robot",
                        title: "AI Resume Generator & Optimizer",
                        subtitle: "Open Source Project",
                        date: "2023",
                        location: "GitHub",
                        desc: "- Built real-time interactive resume builder using FastAPI, Jinja2, and PDF rendering engine.\n- Stars: 1.2k+ on GitHub.",
                        extra: "github.com/alexmorgan/resume-builder"
                    }
                ],
                certifications: [
                    {
                        icon: "fa-brands fa-aws",
                        title: "AWS Certified Solutions Architect – Professional",
                        subtitle: "Amazon Web Services",
                        date: "2023",
                        location: "Online",
                        desc: "Advanced cloud architecture certification.",
                        extra: "Validation ID: AWS-PRO-98421"
                    }
                ],
                achievements: [
                    {
                        icon: "fa-solid fa-trophy",
                        title: "1st Place Winner - Global Cloud Hackathon",
                        subtitle: "TechCrunch Disrupt",
                        date: "2022",
                        location: "San Francisco",
                        desc: "Awarded 1st place among 120 teams for building an AI-powered cloud cost optimizer.",
                        extra: "$10,000 Grand Prize"
                    }
                ]
            }
        };
    }

    // Listen to static inputs in Form view
    document.querySelectorAll('[data-field]').forEach(input => {
        input.addEventListener('input', (e) => {
            const field = e.target.getAttribute('data-field');
            resumeData[field] = e.target.value;
            if (field === 'skills') {
                renderSkillTags();
            }
            triggerPreviewUpdate();
        });
    });

    // Save draft button
    document.getElementById('save-draft-btn').addEventListener('click', () => {
        if (activeMode === 'form') collectDynamicData();
        else syncFromJsonToState();

        fetch('/api/draft', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(resumeData)
        })
        .then(res => res.json())
        .then(data => alert('Draft saved successfully!'))
        .catch(err => alert('Failed to save draft.'));
    });

    // Export PDF button (Backend driven)
    document.getElementById('export-pdf-btn').addEventListener('click', () => {
        if (activeMode === 'form') collectDynamicData();
        else syncFromJsonToState();
        
        const btn = document.getElementById('export-pdf-btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exporting...';
        btn.disabled = true;

        fetch('/api/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(resumeData)
        })
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.blob();
        })
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `${(resumeData.name || 'resume').toLowerCase().replace(/\s+/g, '_')}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
        })
        .catch(err => alert('Failed to export PDF: ' + err))
        .finally(() => {
            btn.innerHTML = originalText;
            btn.disabled = false;
        });
    });

    window.addListSection = (type, title) => {
        const targetContainerId = (type === 'experience' || type === 'education') 
            ? 'dynamic-sections-exp-edu' 
            : 'dynamic-sections-projects-extras';

        const container = document.getElementById(targetContainerId);
        if (!container) return;

        let groupDiv = document.getElementById(`editor-group-${type}`);
        if (!groupDiv) {
            groupDiv = document.createElement('div');
            groupDiv.id = `editor-group-${type}`;
            groupDiv.className = 'form-section';
            groupDiv.innerHTML = `<h3>${title}</h3><div class="items-list"></div><button class="btn btn-secondary btn-sm mt-2" onclick="addItemToSection('${type}')">+ Add Item</button>`;
            container.appendChild(groupDiv);
        }
        window.addItemToSection(type);
    };

    window.addItemToSection = (type, data = null) => {
        const listContainer = document.querySelector(`#editor-group-${type} .items-list`);
        if (!listContainer) return;

        const template = document.getElementById('list-item-template');
        const clone = template.content.cloneNode(true);
        const editorDiv = clone.querySelector('.list-item-editor');
        editorDiv.dataset.type = type;

        if (data) {
            editorDiv.querySelector('.item-icon').value = data.icon || '';
            editorDiv.querySelector('.item-title').value = data.title || '';
            editorDiv.querySelector('.item-subtitle').value = data.subtitle || '';
            editorDiv.querySelector('.item-date').value = data.date || '';
            editorDiv.querySelector('.item-location').value = data.location || '';
            editorDiv.querySelector('.item-desc').value = data.desc || '';
            editorDiv.querySelector('.item-extra').value = data.extra || '';
        }

        editorDiv.querySelectorAll('input, textarea, select').forEach(input => {
            input.addEventListener('input', () => {
                triggerPreviewUpdate();
            });
        });

        listContainer.appendChild(clone);
        if (!data) {
            triggerPreviewUpdate();
        }
    };

    window.triggerPreviewUpdate = () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (activeMode === 'form') {
                collectDynamicData();
            }
            
            fetch('/api/render', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(resumeData)
            })
            .then(res => res.text())
            .then(html => {
                const iframe = document.getElementById('preview-iframe');
                const doc = iframe.contentDocument || iframe.contentWindow.document;
                doc.open();
                doc.write(html);
                doc.close();
            })
            .catch(err => console.error("Error rendering preview:", err));

        }, 300);
    };

    function collectDynamicData() {
        Object.keys(resumeData.sections).forEach(key => resumeData.sections[key] = []);
        const editors = document.querySelectorAll('.list-item-editor');
        editors.forEach(editor => {
            const type = editor.dataset.type;
            const item = {
                icon: editor.querySelector('.item-icon').value,
                title: editor.querySelector('.item-title').value,
                subtitle: editor.querySelector('.item-subtitle').value,
                date: editor.querySelector('.item-date').value,
                location: editor.querySelector('.item-location').value,
                desc: editor.querySelector('.item-desc').value,
                extra: editor.querySelector('.item-extra').value
            };
            if (item.title || item.subtitle || item.desc) {
                if (!resumeData.sections[type]) resumeData.sections[type] = [];
                resumeData.sections[type].push(item);
            }
        });
    }

    function populateForm() {
        document.querySelectorAll('[data-field]').forEach(input => {
            const field = input.getAttribute('data-field');
            if (resumeData[field] !== undefined) {
                input.value = resumeData[field];
            }
        });

        const titles = {
            experience: 'Experience',
            education: 'Education',
            projects: 'Project',
            certifications: 'Certification',
            achievements: 'Achievement'
        };

        const expEduContainer = document.getElementById('dynamic-sections-exp-edu');
        const projExtrasContainer = document.getElementById('dynamic-sections-projects-extras');
        if (expEduContainer) expEduContainer.innerHTML = '';
        if (projExtrasContainer) projExtrasContainer.innerHTML = '';

        if (resumeData.sections) {
            Object.keys(resumeData.sections).forEach(type => {
                const items = resumeData.sections[type];
                if (items && items.length > 0) {
                    const targetContainer = (type === 'experience' || type === 'education') 
                        ? expEduContainer 
                        : projExtrasContainer;
                    
                    if (targetContainer) {
                        let groupDiv = document.createElement('div');
                        groupDiv.id = `editor-group-${type}`;
                        groupDiv.className = 'form-section';
                        groupDiv.innerHTML = `<h3>${titles[type] || type}</h3><div class="items-list"></div><button class="btn btn-secondary btn-sm mt-2" onclick="addItemToSection('${type}')">+ Add Item</button>`;
                        targetContainer.appendChild(groupDiv);

                        items.forEach(item => {
                            window.addItemToSection(type, item);
                        });
                    }
                }
            });
        }
    }

    function escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
