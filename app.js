import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, push, onValue, remove, update } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// ==========================================
// 🔴 IMPORTANT: REPLACE THIS WITH YOUR FIREBASE CONFIG
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyBwhBiyteDnHs36Jof3vbXM8Hx_NbaP820",
  authDomain: "dfms-tracker.firebaseapp.com",
  databaseURL: "https://dfms-tracker-default-rtdb.firebaseio.com",
  projectId: "dfms-tracker",
  storageBucket: "dfms-tracker.firebasestorage.app",
  messagingSenderId: "633995214355",
  appId: "1:633995214355:web:e1b0b7f197fd35579149e6",
  measurementId: "G-DJS0EKDC6P"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const statusesRef = ref(database, 'statuses');

document.addEventListener('DOMContentLoaded', () => {
    // Constants
    const YEAR = 2026;
    const MONTHS = [
        { index: 4, name: 'May' },
        { index: 5, name: 'June' },
        { index: 6, name: 'July' },
        { index: 7, name: 'August' }
    ];
    
    const STATUS_COLORS = {
        'In Office': 'var(--status-in-office)',
        'Telework': 'var(--status-telework)',
        'Leave': 'var(--status-leave)',
        'OCONUS Leave': 'var(--status-oconus)',
        'Regular Pass': 'var(--status-pass)',
        'Temporary Duty': 'var(--status-tdy)',
        'At Different Location': 'var(--status-diff-location)',
        'Weekend/Holiday': 'var(--status-weekend)'
    };

    // State
    let currentMonthIdx = 0; // Starts at May
    let statuses = []; 
    let uncheckedNames = new Set(); 
    let editingId = null;
    let selectedStartDate = null;
    let selectedEndDate = null;

    // DOM Elements
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    const monthLabel = document.getElementById('currentMonthLabel');
    const calendarDays = document.getElementById('calendarDays');
    
    const form = document.getElementById('statusForm');
    const personNameInput = document.getElementById('personName');
    const nameList = document.getElementById('nameList');
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    const statusOptionInput = document.getElementById('statusOption');
    
    const submitBtn = document.getElementById('submitBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const deleteStatusBtn = document.getElementById('deleteStatusBtn');
    
    const legendContainer = document.getElementById('legendContainer');
    const selectAllNamesBtn = document.getElementById('selectAllNames');
    const nameCheckboxesContainer = document.getElementById('nameCheckboxes');

    // Initialize UI
    initLegend();
    renderCalendar();

    // ------------------------------------------
    // FIREBASE SYNC
    // ------------------------------------------
    onValue(statusesRef, (snapshot) => {
        const data = snapshot.val();
        statuses = [];
        if (data) {
            for (let key in data) {
                statuses.push({
                    id: key,
                    ...data[key]
                });
            }
        }
        updateNameFilterAndDatalist();
        renderCalendar();
    });

    // Event Listeners
    prevBtn.addEventListener('click', () => {
        if (currentMonthIdx > 0) {
            currentMonthIdx--;
            renderCalendar();
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentMonthIdx < MONTHS.length - 1) {
            currentMonthIdx++;
            renderCalendar();
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = personNameInput.value.trim();
        const startDate = startDateInput.value;
        const endDate = endDateInput.value;
        const statusOption = statusOptionInput.value;

        if (new Date(startDate) > new Date(endDate)) {
            alert('Start Date must be before or equal to End Date.');
            return;
        }

        const statusData = { name, startDate, endDate, status: statusOption };

        if (editingId) {
            const itemRef = ref(database, 'statuses/' + editingId);
            update(itemRef, statusData).then(resetForm);
        } else {
            push(statusesRef, statusData).then(() => {
                // Keep the name when adding a new status so it's easier to add multiple
                const currentName = personNameInput.value;
                resetForm();
                personNameInput.value = currentName;
            });
        }
    });
    
    cancelEditBtn.addEventListener('click', resetForm);
    
    deleteStatusBtn.addEventListener('click', () => {
        if (editingId && confirm('Are you sure you want to delete this status?')) {
            const itemRef = ref(database, 'statuses/' + editingId);
            remove(itemRef).then(resetForm);
        }
    });

    selectAllNamesBtn.addEventListener('change', (e) => {
        const uniqueNames = [...new Set(statuses.map(s => s.name))];
        if (e.target.checked) {
            uncheckedNames.clear();
        } else {
            uniqueNames.forEach(n => uncheckedNames.add(n));
        }
        updateNameFilterAndDatalist();
        renderCalendar();
    });

    // Functions
    function resetForm() {
        editingId = null;
        selectedStartDate = null;
        selectedEndDate = null;
        form.reset();
        submitBtn.textContent = 'Add Status';
        cancelEditBtn.style.display = 'none';
        deleteStatusBtn.style.display = 'none';
        renderCalendar();
    }

    function updateNameFilterAndDatalist() {
        const uniqueNames = [...new Set(statuses.map(s => s.name))].sort();
        
        // Update check boxes
        nameCheckboxesContainer.innerHTML = '';
        uniqueNames.forEach(name => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = name;
            cb.checked = !uncheckedNames.has(name);
            cb.addEventListener('change', (e) => {
                if (e.target.checked) uncheckedNames.delete(name);
                else uncheckedNames.add(name);
                updateSelectAllState();
                renderCalendar();
            });
            label.appendChild(cb);
            label.appendChild(document.createTextNode(' ' + name));
            nameCheckboxesContainer.appendChild(label);
        });
        
        // Update Datalist
        nameList.innerHTML = '';
        uniqueNames.forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            nameList.appendChild(option);
        });
        
        updateSelectAllState();
    }

    function updateSelectAllState() {
        const uniqueNames = [...new Set(statuses.map(s => s.name))];
        if (uniqueNames.length === 0) {
            selectAllNamesBtn.checked = true;
            return;
        }
        selectAllNamesBtn.checked = uncheckedNames.size === 0;
    }

    function initLegend() {
        for (const [status, color] of Object.entries(STATUS_COLORS)) {
            const item = document.createElement('div');
            item.className = 'legend-item';
            const colorBox = document.createElement('div');
            colorBox.className = 'legend-color';
            colorBox.style.backgroundColor = color;
            const text = document.createElement('span');
            text.textContent = status;
            item.appendChild(colorBox);
            item.appendChild(text);
            legendContainer.appendChild(item);
        }
    }

    function handleCalendarClick(dateString) {
        // Only clear the statusOption, keep the name.
        statusOptionInput.value = '';
        
        if (!selectedStartDate || (selectedStartDate && selectedEndDate)) {
            // 1st click (or reset after 3rd click)
            selectedStartDate = dateString;
            selectedEndDate = null;
            startDateInput.value = dateString;
            endDateInput.value = '';
        } else if (selectedStartDate && !selectedEndDate) {
            // 2nd click
            if (dateString >= selectedStartDate) {
                selectedEndDate = dateString;
                endDateInput.value = dateString;
            } else {
                // If clicked before start date, restart selection
                selectedStartDate = dateString;
                startDateInput.value = dateString;
            }
        }
        
        renderCalendar();
    }

    function enterEditMode(statusRecord) {
        editingId = statusRecord.id;
        personNameInput.value = statusRecord.name;
        startDateInput.value = statusRecord.startDate;
        endDateInput.value = statusRecord.endDate;
        statusOptionInput.value = statusRecord.status;
        
        selectedStartDate = statusRecord.startDate;
        selectedEndDate = statusRecord.endDate;
        
        submitBtn.textContent = 'Update Status';
        cancelEditBtn.style.display = 'block';
        deleteStatusBtn.style.display = 'block';
        
        // Ensure month view jumps to start date if not in current view
        const d = new Date(statusRecord.startDate);
        const m = d.getMonth();
        const monthMatch = MONTHS.findIndex(mo => mo.index === m);
        if (monthMatch !== -1 && monthMatch !== currentMonthIdx) {
            currentMonthIdx = monthMatch;
        }
        
        renderCalendar();
    }

    function renderCalendar() {
        calendarDays.innerHTML = '';
        const currentMonth = MONTHS[currentMonthIdx];
        monthLabel.textContent = `${currentMonth.name} ${YEAR}`;
        
        prevBtn.disabled = currentMonthIdx === 0;
        nextBtn.disabled = currentMonthIdx === MONTHS.length - 1;

        const firstDay = new Date(YEAR, currentMonth.index, 1);
        const lastDay = new Date(YEAR, currentMonth.index + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startDayOfWeek = firstDay.getDay();
        
        const today = new Date();
        const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        for (let i = 0; i < startDayOfWeek; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'day-cell empty';
            calendarDays.appendChild(emptyCell);
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const dateString = `${YEAR}-${String(currentMonth.index + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const dayCell = document.createElement('div');
            dayCell.className = 'day-cell';
            
            // Allow clicking day to select ranges
            dayCell.style.cursor = 'pointer';
            dayCell.addEventListener('click', () => handleCalendarClick(dateString));

            // Selection Logic
            if (dateString === selectedStartDate) dayCell.classList.add('selection-start');
            if (dateString === selectedEndDate) dayCell.classList.add('selection-end');
            if (selectedStartDate && selectedEndDate && dateString > selectedStartDate && dateString < selectedEndDate) {
                dayCell.classList.add('selection-in-between');
            }

            if (dateString === todayString) dayCell.classList.add('today');
            
            const dayNum = document.createElement('div');
            dayNum.className = 'day-number';
            dayNum.textContent = i;
            dayCell.appendChild(dayNum);
            
            const dayStatuses = statuses.filter(s => {
                const isActiveDate = dateString >= s.startDate && dateString <= s.endDate;
                const isNameChecked = !uncheckedNames.has(s.name);
                return isActiveDate && isNameChecked;
            });

            dayStatuses.forEach(s => {
                const badge = document.createElement('div');
                badge.className = 'status-badge';
                badge.style.backgroundColor = STATUS_COLORS[s.status];
                badge.style.color = '#fff';
                badge.textContent = `${s.name} - ${s.status}`;
                badge.title = `${s.name}: ${s.status}`;
                
                badge.addEventListener('click', (e) => {
                    e.stopPropagation();
                    enterEditMode(s);
                });

                // Add a visual cue if this badge is currently being edited
                if (editingId === s.id) {
                    badge.style.outline = '2px solid white';
                    badge.style.outlineOffset = '1px';
                }

                dayCell.appendChild(badge);
            });
            
            calendarDays.appendChild(dayCell);
        }
    }
});
