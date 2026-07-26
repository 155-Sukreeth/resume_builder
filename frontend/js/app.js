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
        primary_color: '#0A5B5A',
        accent_color: '#1abfbf',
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
    let activeIconTargetItem = null;

    // FontAwesome Icons Catalog for Visual Icon Picker
    const iconCatalog = [
        { class: 'fa-solid fa-briefcase', name: 'Briefcase' },
        { class: 'fa-solid fa-graduation-cap', name: 'Graduation' },
        { class: 'fa-solid fa-trophy', name: 'Trophy' },
        { class: 'fa-solid fa-certificate', name: 'Certificate' },
        { class: 'fa-solid fa-award', name: 'Award' },
        { class: 'fa-solid fa-star', name: 'Star' },
        { class: 'fa-solid fa-cloud', name: 'Cloud' },
        { class: 'fa-solid fa-database', name: 'Database' },
        { class: 'fa-solid fa-server', name: 'Server' },
        { class: 'fa-solid fa-network-wired', name: 'Network' },
        { class: 'fa-solid fa-microchip', name: 'Microchip' },
        { class: 'fa-solid fa-robot', name: 'Robot' },
        { class: 'fa-solid fa-brain', name: 'Brain' },
        { class: 'fa-solid fa-code', name: 'Code' },
        { class: 'fa-solid fa-laptop-code', name: 'Laptop' },
        { class: 'fa-solid fa-cogs', name: 'Gears' },
        { class: 'fa-solid fa-chart-line', name: 'Chart' },
        { class: 'fa-brands fa-python', name: 'Python' },
        { class: 'fa-brands fa-aws', name: 'AWS' },
        { class: 'fa-brands fa-docker', name: 'Docker' },
        { class: 'fa-brands fa-github', name: 'GitHub' }
    ];

    // --- Toast Notification System ---
    function showToast(message, type = 'info', duration = 3000) {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconClass = 'fa-circle-info';
        if (type === 'success') iconClass = 'fa-circle-check';
        if (type === 'error') iconClass = 'fa-circle-exclamation';

        toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${escapeHtml(message)}</span>`;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // --- Zoom Controller ---
    let currentZoom = 1.0;
    const previewIframe = document.getElementById('preview-iframe');
    const zoomOutBtn = document.getElementById('zoom-out-btn');
    const zoomInBtn = document.getElementById('zoom-in-btn');
    const zoomResetBtn = document.getElementById('zoom-reset-btn');
    const zoomLevelText = document.getElementById('zoom-level-text');

    function applyZoom(zoom) {
        currentZoom = Math.min(1.5, Math.max(0.5, zoom));
        previewIframe.style.transform = `scale(${currentZoom})`;
        zoomLevelText.textContent = `${Math.round(currentZoom * 100)}%`;
    }

    zoomInBtn.addEventListener('click', () => applyZoom(currentZoom + 0.1));
    zoomOutBtn.addEventListener('click', () => applyZoom(currentZoom - 0.1));
    zoomResetBtn.addEventListener('click', () => applyZoom(1.0));

    // --- Right Templates & Themes Drawer (2-Step Workflow) ---
    const templateDrawer = document.getElementById('template-drawer');
    const toggleDrawerBtn = document.getElementById('toggle-drawer-btn');
    const closeDrawerBtn = document.getElementById('close-drawer-btn');
    const drawerHeaderTitle = document.getElementById('drawer-header-title');
    const drawerStepTemplates = document.getElementById('drawer-step-templates');
    const drawerStepCustomize = document.getElementById('drawer-step-customize');
    const backToTemplatesBtn = document.getElementById('back-to-templates-btn');
    const customizingTemplateName = document.getElementById('customizing-template-name');
    const templateCards = document.querySelectorAll('.template-card');
    const colorSwatchBtns = document.querySelectorAll('.color-swatch-btn');

    toggleDrawerBtn.addEventListener('click', () => {
        templateDrawer.classList.toggle('open');
    });

    closeDrawerBtn.addEventListener('click', () => {
        templateDrawer.classList.remove('open');
    });

    // Step 1: Select Template Card
    templateCards.forEach(card => {
        card.addEventListener('click', () => {
            const templateId = card.getAttribute('data-template');
            const templateTitle = card.querySelector('.template-card-title').textContent.trim();

            // Highlight Active Card
            templateCards.forEach(c => {
                c.classList.remove('active');
                const badge = c.querySelector('.template-card-badge');
                if (badge) badge.remove();
                const btn = c.querySelector('.select-template-btn');
                btn.className = 'btn btn-secondary template-card-btn select-template-btn';
                btn.innerHTML = 'Select & Customize <i class="fa-solid fa-arrow-right"></i>';
            });

            card.classList.add('active');
            const header = card.querySelector('.template-card-header');
            const badge = document.createElement('span');
            badge.className = 'template-card-badge';
            badge.textContent = 'ACTIVE';
            header.appendChild(badge);

            const activeBtn = card.querySelector('.select-template-btn');
            activeBtn.className = 'btn btn-primary template-card-btn select-template-btn';
            activeBtn.innerHTML = 'Customize Template <i class="fa-solid fa-arrow-right"></i>';

            resumeData.template_id = templateId;

            // Transition to Step 2 (Customization Screen)
            openCustomizationStep(templateTitle);
            triggerPreviewUpdate();
            showToast(`Selected ${templateTitle}! Customize colors below.`, 'info');
        });
    });

    function openCustomizationStep(templateTitle) {
        drawerStepTemplates.style.display = 'none';
        drawerStepCustomize.style.display = 'block';
        drawerHeaderTitle.innerHTML = `<i class="fa-solid fa-sliders"></i> Customize ${escapeHtml(templateTitle)}`;
        customizingTemplateName.innerHTML = `<i class="fa-solid fa-swatchbook"></i> ${escapeHtml(templateTitle)} Styling`;
    }

    // Step 2: Back to Templates Button
    backToTemplatesBtn.addEventListener('click', () => {
        drawerStepCustomize.style.display = 'none';
        drawerStepTemplates.style.display = 'block';
        drawerHeaderTitle.innerHTML = `<i class="fa-solid fa-palette"></i> Choose Template`;
    });

    // Color Palette Selection inside Step 2
    colorSwatchBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            colorSwatchBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            resumeData.primary_color = btn.getAttribute('data-primary');
            resumeData.accent_color = btn.getAttribute('data-accent');
            
            triggerPreviewUpdate();
            showToast('Color theme updated!', 'success');
        });
    });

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

    // --- Visual Icon Picker Modal ---
    const iconModal = document.getElementById('icon-picker-modal');
    const iconGridContainer = document.getElementById('icon-grid-container');
    const closeIconModalBtn = document.getElementById('close-icon-modal-btn');

    iconCatalog.forEach(iconItem => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-option-btn';
        btn.innerHTML = `<i class="${iconItem.class}"></i><span>${iconItem.name}</span>`;
        btn.addEventListener('click', () => {
            if (activeIconTargetItem) {
                const hiddenInput = activeIconTargetItem.querySelector('.item-icon');
                const triggerPreview = activeIconTargetItem.querySelector('.selected-icon-preview');
                const triggerLabel = activeIconTargetItem.querySelector('.selected-icon-label');
                const headerIcon = activeIconTargetItem.querySelector('.item-icon-display');

                hiddenInput.value = iconItem.class;
                triggerPreview.className = `selected-icon-preview ${iconItem.class}`;
                triggerLabel.textContent = iconItem.name;
                headerIcon.className = `item-icon-display ${iconItem.class}`;
                triggerPreviewUpdate();
            }
            closeIconModal();
        });
        iconGridContainer.appendChild(btn);
    });

    closeIconModalBtn.addEventListener('click', closeIconModal);
    iconModal.addEventListener('click', (e) => {
        if (e.target === iconModal) closeIconModal();
    });

    function closeIconModal() {
        iconModal.style.display = 'none';
        activeIconTargetItem = null;
    }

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
            showToast('JSON Formatted!', 'info');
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
        showToast('JSON file exported!', 'success');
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
                showToast('JSON Resume imported successfully!', 'success');
            } catch (err) {
                showToast('Error parsing JSON file: ' + err.message, 'error');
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
        showToast('Sample data loaded!', 'info');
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
            github: "github.com/alexmorgan-dev",
            location: "San Francisco, CA",
            summary: "Innovative Senior Software Engineer with 7+ years of experience designing scalable microservices, cloud-native backend systems, and modern web applications. Passionate about system architecture, high-performance web APIs, and developer tooling.",
            skills: "Python, FastAPI, JavaScript, TypeScript, React, Node.js, Docker, Kubernetes, AWS, PostgreSQL, Redis, CI/CD, Git, GraphQL",
            primary_color: "#0A5B5A",
            accent_color: "#1abfbf",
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
        .then(data => showToast('Draft saved successfully!', 'success'))
        .catch(err => showToast('Failed to save draft.', 'error'));
    });

    // Export PDF button (Backend driven)
    document.getElementById('export-pdf-btn').addEventListener('click', () => {
        if (activeMode === 'form') collectDynamicData();
        else syncFromJsonToState();
        
        const btn = document.getElementById('export-pdf-btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exporting...';
        btn.disabled = true;
        showToast('Generating PDF...', 'info');

        fetch('/api/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(getRenderPayload())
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
            showToast('PDF downloaded!', 'success');
        })
        .catch(err => showToast('Failed to export PDF: ' + err.message, 'error'))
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

        const headerDiv = editorDiv.querySelector('.list-item-header');
        const headerTitleText = editorDiv.querySelector('.header-text-preview');
        const headerIconDisplay = editorDiv.querySelector('.item-icon-display');
        const iconSelectTrigger = editorDiv.querySelector('.icon-select-trigger');
        const selectedIconPreview = editorDiv.querySelector('.selected-icon-preview');
        const selectedIconLabel = editorDiv.querySelector('.selected-icon-label');
        const hiddenIconInput = editorDiv.querySelector('.item-icon');

        const titleInput = editorDiv.querySelector('.item-title');
        const subtitleInput = editorDiv.querySelector('.item-subtitle');
        const dateInput = editorDiv.querySelector('.item-date');
        const locationInput = editorDiv.querySelector('.item-location');
        const descInput = editorDiv.querySelector('.item-desc');
        const extraInput = editorDiv.querySelector('.item-extra');

        if (data) {
            const iconClass = data.icon || 'fa-solid fa-briefcase';
            hiddenIconInput.value = iconClass;
            selectedIconPreview.className = `selected-icon-preview ${iconClass}`;
            headerIconDisplay.className = `item-icon-display ${iconClass}`;
            
            const foundObj = iconCatalog.find(i => i.class === iconClass);
            selectedIconLabel.textContent = foundObj ? foundObj.name : 'Select Icon...';

            titleInput.value = data.title || '';
            subtitleInput.value = data.subtitle || '';
            dateInput.value = data.date || '';
            locationInput.value = data.location || '';
            descInput.value = data.desc || '';
            extraInput.value = data.extra || '';

            headerTitleText.textContent = getHeaderTitlePreview(data.title, data.subtitle, type);
        } else {
            headerTitleText.textContent = `New ${type.charAt(0).toUpperCase() + type.slice(1)}`;
        }

        // Initialize Interactive Bullet Manager for description
        setupBulletsManager(editorDiv, data ? data.desc : '');
        
        // Visibility Toggle Handler (Hide/Show Item)
        const toggleVisibilityBtn = editorDiv.querySelector('.toggle-visibility-btn');
        const hiddenBadge = editorDiv.querySelector('.item-hidden-badge');
        
        function updateVisibilityUI(isHidden) {
            editorDiv.dataset.hidden = isHidden;
            if (isHidden) {
                editorDiv.classList.add('item-hidden');
                toggleVisibilityBtn.classList.add('is-hidden');
                toggleVisibilityBtn.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
                toggleVisibilityBtn.title = 'Item Hidden (Click to Show)';
                if (hiddenBadge) hiddenBadge.style.display = 'inline-block';
            } else {
                editorDiv.classList.remove('item-hidden');
                toggleVisibilityBtn.classList.remove('is-hidden');
                toggleVisibilityBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
                toggleVisibilityBtn.title = 'Item Visible (Click to Hide)';
                if (hiddenBadge) hiddenBadge.style.display = 'none';
            }
        }

        updateVisibilityUI(Boolean(data && data.hidden));

        toggleVisibilityBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isCurrentlyHidden = editorDiv.dataset.hidden === 'true';
            updateVisibilityUI(!isCurrentlyHidden);
            collectDynamicData();
            triggerPreviewUpdate();
            showToast(!isCurrentlyHidden ? 'Item hidden from preview & PDF' : 'Item visible in preview & PDF', 'info');
        });

        headerDiv.addEventListener('click', (e) => {
            if (e.target.closest('.item-action-btn')) return;
            editorDiv.classList.toggle('collapsed');
        });

        editorDiv.querySelector('.move-up-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            const prev = editorDiv.previousElementSibling;
            if (prev) {
                listContainer.insertBefore(editorDiv, prev);
                triggerPreviewUpdate();
            }
        });

        editorDiv.querySelector('.move-down-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            const next = editorDiv.nextElementSibling;
            if (next) {
                listContainer.insertBefore(next, editorDiv);
                triggerPreviewUpdate();
            }
        });

        editorDiv.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            editorDiv.remove();
            triggerPreviewUpdate();
        });

        iconSelectTrigger.addEventListener('click', () => {
            activeIconTargetItem = editorDiv;
            iconModal.style.display = 'flex';
        });

        [titleInput, subtitleInput].forEach(inp => {
            inp.addEventListener('input', () => {
                headerTitleText.textContent = getHeaderTitlePreview(titleInput.value, subtitleInput.value, type);
            });
        });

        editorDiv.querySelectorAll('input:not(.bullet-input-field)').forEach(inp => {
            inp.addEventListener('input', () => {
                triggerPreviewUpdate();
            });
        });

        if (!data && listContainer.firstChild) {
            listContainer.insertBefore(clone, listContainer.firstChild);
        } else {
            listContainer.appendChild(clone);
        }

        if (!data) {
            triggerPreviewUpdate();
        }
    };

    function setupBulletsManager(editorDiv, initialDesc = '') {
        const bulletsList = editorDiv.querySelector('.bullets-list');
        const addBulletBtn = editorDiv.querySelector('.add-bullet-btn');
        const hiddenDescInput = editorDiv.querySelector('.item-desc');

        if (!bulletsList || !addBulletBtn || !hiddenDescInput) return;

        bulletsList.innerHTML = '';

        let lines = (initialDesc || '')
            .split('\n')
            .map(l => l.trim().replace(/^[-•*]\s*/, ''))
            .filter(l => l.length > 0);

        if (lines.length === 0) {
            lines = [''];
        }

        lines.forEach(text => {
            createBulletRow(text);
        });

        updateHiddenDesc(false);

        // Prepend new bullet to top/beginning of list when clicking Add Bullet
        addBulletBtn.addEventListener('click', () => {
            const newRow = createBulletRow('', true);
            const input = newRow.querySelector('.bullet-input-field');
            if (input) input.focus();
            updateHiddenDesc();
        });

        function createBulletRow(text = '', prependAtStart = false) {
            const row = document.createElement('div');
            row.className = 'bullet-item-row';
            row.innerHTML = `
                <span class="bullet-dot">•</span>
                <input type="text" class="bullet-input-field" placeholder="Describe your achievement or responsibility..." value="${escapeHtml(text)}">
                <div class="bullet-actions">
                    <button type="button" class="bullet-btn move-up-bullet" title="Move Up"><i class="fa-solid fa-chevron-up"></i></button>
                    <button type="button" class="bullet-btn move-down-bullet" title="Move Down"><i class="fa-solid fa-chevron-down"></i></button>
                    <button type="button" class="bullet-btn remove-bullet" title="Delete"><i class="fa-solid fa-xmark"></i></button>
                </div>
            `;

            const input = row.querySelector('.bullet-input-field');

            input.addEventListener('input', () => {
                updateHiddenDesc();
            });

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const newRow = createBulletRow('');
                    if (row.nextElementSibling) {
                        bulletsList.insertBefore(newRow, row.nextElementSibling);
                    } else {
                        bulletsList.appendChild(newRow);
                    }
                    const newInp = newRow.querySelector('.bullet-input-field');
                    if (newInp) newInp.focus();
                    updateHiddenDesc();
                } else if (e.key === 'Backspace' && input.value === '') {
                    if (bulletsList.children.length > 1) {
                        e.preventDefault();
                        const prevRow = row.previousElementSibling || row.nextElementSibling;
                        row.remove();
                        if (prevRow) {
                            const prevInp = prevRow.querySelector('.bullet-input-field');
                            if (prevInp) prevInp.focus();
                        }
                        updateHiddenDesc();
                    }
                }
            });

            row.querySelector('.move-up-bullet').addEventListener('click', () => {
                const prev = row.previousElementSibling;
                if (prev) {
                    bulletsList.insertBefore(row, prev);
                    updateHiddenDesc();
                }
            });

            row.querySelector('.move-down-bullet').addEventListener('click', () => {
                const next = row.nextElementSibling;
                if (next) {
                    bulletsList.insertBefore(next, row);
                    updateHiddenDesc();
                }
            });

            row.querySelector('.remove-bullet').addEventListener('click', () => {
                if (bulletsList.children.length > 1) {
                    row.remove();
                } else {
                    input.value = '';
                }
                updateHiddenDesc();
            });

            if (prependAtStart && bulletsList.firstChild) {
                bulletsList.insertBefore(row, bulletsList.firstChild);
            } else {
                bulletsList.appendChild(row);
            }
            return row;
        }

        function updateHiddenDesc(trigger = true) {
            const bulletInputs = bulletsList.querySelectorAll('.bullet-input-field');
            const bulletTexts = Array.from(bulletInputs)
                .map(inp => inp.value.trim())
                .filter(t => t.length > 0);

            if (bulletTexts.length > 0) {
                hiddenDescInput.value = bulletTexts.map(t => `- ${t}`).join('\n');
            } else {
                hiddenDescInput.value = '';
            }

            if (trigger) {
                triggerPreviewUpdate();
            }
        }
    }

    function getHeaderTitlePreview(title, subtitle, type) {
        if (title && subtitle) return `${title} @ ${subtitle}`;
        if (title) return title;
        if (subtitle) return subtitle;
        return `New ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    }

    function getRenderPayload() {
        const clone = JSON.parse(JSON.stringify(resumeData));
        if (clone.sections) {
            Object.keys(clone.sections).forEach(secKey => {
                if (Array.isArray(clone.sections[secKey])) {
                    clone.sections[secKey] = clone.sections[secKey].filter(item => {
                        return item && item.hidden !== true && item.hidden !== 'true';
                    });
                }
            });
        }
        return clone;
    }

    window.triggerPreviewUpdate = () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (activeMode === 'form') {
                collectDynamicData();
            }
            
            const payload = getRenderPayload();

            fetch('/api/render', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(res => res.text())
            .then(html => {
                const doc = previewIframe.contentDocument || previewIframe.contentWindow.document;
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
                extra: editor.querySelector('.item-extra').value,
                hidden: editor.dataset.hidden === 'true'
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

        // Set active color swatch if defined
        if (resumeData.primary_color) {
            colorSwatchBtns.forEach(btn => {
                if (btn.getAttribute('data-primary') === resumeData.primary_color) {
                    colorSwatchBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                }
            });
        }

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
