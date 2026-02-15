document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let schema = JSON.parse(localStorage.getItem('formSchema')) || [
        { id: 'f1', name: 'Nombre', type: 'text' },
        { id: 'f2', name: 'Email', type: 'email' }
    ];
    let records = JSON.parse(localStorage.getItem('formRecords')) || [];
    let isEditing = false;

    // --- DOM Elements ---
    const tabs = {
        form: document.getElementById('tab-form'),
        list: document.getElementById('tab-list'),
        config: document.getElementById('tab-config')
    };
    const views = {
        form: document.getElementById('form-view'),
        list: document.getElementById('list-view'),
        builder: document.getElementById('builder-view')
    };

    const formFieldsContainer = document.getElementById('form-fields-container');
    const fieldsList = document.getElementById('fields-list');
    const dynamicForm = document.getElementById('dynamic-form');
    const recordsContainer = document.getElementById('records-container');
    const exportBtn = document.getElementById('export-excel');
    const deleteAllBtn = document.getElementById('delete-all');
    const submitBtn = document.getElementById('submit-btn');

    // --- Navigation Logic ---
    const switchTab = (tabName) => {
        Object.keys(views).forEach(v => views[v].classList.remove('active'));
        Object.keys(tabs).forEach(t => tabs[t].classList.remove('active'));

        if (tabName === 'form') {
            tabs.form.classList.add('active');
            views.form.classList.add('active');
            renderDynamicForm();
        } else if (tabName === 'list') {
            tabs.list.classList.add('active');
            views.list.classList.add('active');
            renderRecords();
        } else if (tabName === 'config') {
            tabs.config.classList.add('active');
            views.builder.classList.add('active');
            renderBuilder();
        }
    };

    tabs.form.addEventListener('click', () => { resetForm(); switchTab('form'); });
    tabs.list.addEventListener('click', () => switchTab('list'));
    tabs.config.addEventListener('click', () => switchTab('config'));

    // --- Builder Logic ---
    const renderBuilder = () => {
        fieldsList.innerHTML = schema.map(field => `
            <div class="field-item">
                <div class="field-info">
                    <span class="field-label">${field.name}</span>
                    <span class="field-type">${field.type}</span>
                </div>
                <button class="action-btn delete-btn" onclick="removeField('${field.id}')">Eliminar</button>
            </div>
        `).join('');
    };

    document.getElementById('add-field-btn').addEventListener('click', () => {
        const nameInput = document.getElementById('new-field-name');
        const typeSelect = document.getElementById('new-field-type');

        if (!nameInput.value.trim()) {
            alert('Por favor ingressa un nombre para el campo.');
            return;
        }

        const newField = {
            id: 'f_' + Date.now(),
            name: nameInput.value.trim(),
            type: typeSelect.value
        };

        schema.push(newField);
        localStorage.setItem('formSchema', JSON.stringify(schema));
        nameInput.value = '';
        renderBuilder();
    });

    window.removeField = (id) => {
        if (confirm('Al eliminar este campo, se perderán los datos asociados en la lista de registros. ¿Continuar?')) {
            schema = schema.filter(f => f.id !== id);
            localStorage.setItem('formSchema', JSON.stringify(schema));
            renderBuilder();
        }
    };

    // --- Form Rendering ---
    const renderDynamicForm = () => {
        formFieldsContainer.innerHTML = schema.map(field => `
            <div class="input-group">
                <label for="${field.id}">${field.name}</label>
                ${field.type === 'textarea'
                ? `<textarea id="${field.id}" rows="3" placeholder="Ingresa ${field.name.toLowerCase()}"></textarea>`
                : `<input type="${field.type}" id="${field.id}" placeholder="Ingresa ${field.name.toLowerCase()}">`
            }
            </div>
        `).join('');
    };

    dynamicForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const entryId = document.getElementById('edit-id').value || Date.now().toString();
        const data = { _id: entryId, _date: new Date().toLocaleString() };

        schema.forEach(field => {
            const input = document.getElementById(field.id);
            data[field.id] = input.value;
        });

        if (isEditing) {
            records = records.map(r => r._id === entryId ? data : r);
            isEditing = false;
        } else {
            records.push(data);
        }

        localStorage.setItem('formRecords', JSON.stringify(records));
        resetForm();
        switchTab('list');
    });

    const resetForm = () => {
        dynamicForm.reset();
        document.getElementById('edit-id').value = '';
        submitBtn.textContent = 'Guardar Datos';
        isEditing = false;
    };

    // --- Records Rendering ---
    const renderRecords = () => {
        if (records.length === 0) {
            recordsContainer.innerHTML = '<div class="empty-state"><p>No hay registros guardados aún.</p></div>';
            return;
        }

        recordsContainer.innerHTML = records.map(record => {
            const fieldCells = schema.map(field => `
                <p class="record-info"><strong>${field.name}:</strong> ${record[field.id] || '-'}</p>
            `).join('');

            return `
                <div class="record-card">
                    <div class="record-content">
                        ${fieldCells}
                        <p class="record-info" style="opacity: 0.5; font-size: 0.7rem; margin-top: 5px;">Fecha: ${record._date}</p>
                    </div>
                    <div class="record-actions">
                        <button class="action-btn edit-btn" onclick="editRecord('${record._id}')">Editar</button>
                        <button class="action-btn delete-btn" onclick="deleteRecord('${record._id}')">Eliminar</button>
                    </div>
                </div>
            `;
        }).join('');
    };

    window.editRecord = (id) => {
        const record = records.find(r => r._id === id);
        if (record) {
            switchTab('form');
            document.getElementById('edit-id').value = record._id;
            schema.forEach(field => {
                const input = document.getElementById(field.id);
                if (input) input.value = record[field.id] || '';
            });
            isEditing = true;
            submitBtn.textContent = 'Actualizar Registro';
        }
    };

    window.deleteRecord = (id) => {
        if (confirm('¿Eliminar este registro?')) {
            records = records.filter(r => r._id !== id);
            localStorage.setItem('formRecords', JSON.stringify(records));
            renderRecords();
        }
    };

    // --- Bulk Delete ---
    deleteAllBtn.addEventListener('click', () => {
        if (records.length === 0) {
            alert('No hay registros para borrar.');
            return;
        }

        if (confirm('¿Estás seguro de que deseas borrar TODOS los registros? Esta acción no se puede deshacer.')) {
            records = [];
            localStorage.setItem('formRecords', JSON.stringify(records));
            renderRecords();
        }
    });

    // --- Excel Export ---
    exportBtn.addEventListener('click', () => {
        if (records.length === 0) {
            alert('No hay datos para exportar.');
            return;
        }

        const exportData = records.map(r => {
            const row = {};
            schema.forEach(field => {
                row[field.name] = r[field.id];
            });
            row['Fecha de Registro'] = r._date;
            return row;
        });

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Registros");
        XLSX.writeFile(workbook, `registros_personalizados_${Date.now()}.xlsx`);
    });

    // Initial load
    renderDynamicForm();

    // --- Service Worker Registration ---
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(reg => console.log('SW Registered', reg))
                .catch(err => console.log('SW Failed', err));
        });
    }
});
