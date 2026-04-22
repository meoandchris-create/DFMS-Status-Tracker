document.addEventListener('DOMContentLoaded', () => {
    // Constants
    const YEAR = 2026;
    const MONTHS = [
        { index: 4, name: 'May' },    // 0-indexed: 4 is May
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
        'Weekend/Holiday': 'var(--status-weekend)'
    };

    // State
    let currentMonthIdx = 0; // Starts at May
    let statuses = JSON.parse(localStorage.getItem('deptStatuses')) || [];
    let uncheckedNames = new Set(); // Tracks names that are unchecked

    // DOM Elements
    const prevBtn = document.getElementById('prevMonth');
    const nextBtn = document.getElementById('nextMonth');
    const monthLabel = document.getElementById('currentMonthLabel');
    const calendarDays = document.getElementById('calendarDays');
    const form = document.getElementById('statusForm');
    const legendContainer = document.getElementById('legendContainer');
    const selectAllNamesBtn = document.getElementById('selectAllNames');
    const nameCheckboxesContainer = document.getElementById('nameCheckboxes');

    // Initialize
    initLegend();
    updateNameFilter();
    renderCalendar();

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
        
        const firstName = document.getElementById('firstName').value.trim();
        const lastName = document.getElementById('lastName').value.trim();
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        const statusOption = document.getElementById('statusOption').value;

        // Basic validation
        if (new Date(startDate) > new Date(endDate)) {
            alert('Start Date must be before or equal to End Date.');
            return;
        }

        const newStatus = {
            id: Date.now().toString(),
            name: `${firstName} ${lastName}`,
            startDate,
            endDate,
            status: statusOption
        };

        statuses.push(newStatus);
        localStorage.setItem('deptStatuses', JSON.stringify(statuses));
        
        // Reset form
        form.reset();
        
        // Render
        updateNameFilter();
        renderCalendar();
    });

    selectAllNamesBtn.addEventListener('change', (e) => {
        const uniqueNames = [...new Set(statuses.map(s => s.name))];
        if (e.target.checked) {
            uncheckedNames.clear();
        } else {
            uniqueNames.forEach(n => uncheckedNames.add(n));
        }
        updateNameFilter();
        renderCalendar();
    });

    // Functions
    function updateNameFilter() {
        const uniqueNames = [...new Set(statuses.map(s => s.name))].sort();
        
        nameCheckboxesContainer.innerHTML = '';
        
        uniqueNames.forEach(name => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = name;
            cb.checked = !uncheckedNames.has(name);
            
            cb.addEventListener('change', (e) => {
                if (e.target.checked) {
                    uncheckedNames.delete(name);
                } else {
                    uncheckedNames.add(name);
                }
                updateSelectAllState();
                renderCalendar();
            });
            
            label.appendChild(cb);
            label.appendChild(document.createTextNode(' ' + name));
            nameCheckboxesContainer.appendChild(label);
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

    function renderCalendar() {
        calendarDays.innerHTML = '';
        
        const currentMonth = MONTHS[currentMonthIdx];
        monthLabel.textContent = `${currentMonth.name} ${YEAR}`;
        
        // Update button states
        prevBtn.disabled = currentMonthIdx === 0;
        nextBtn.disabled = currentMonthIdx === MONTHS.length - 1;

        const firstDay = new Date(YEAR, currentMonth.index, 1);
        const lastDay = new Date(YEAR, currentMonth.index + 1, 0);
        
        const daysInMonth = lastDay.getDate();
        const startDayOfWeek = firstDay.getDay(); // 0 is Sunday
        
        const today = new Date();
        const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        // Empty cells before start of month
        for (let i = 0; i < startDayOfWeek; i++) {
            const emptyCell = document.createElement('div');
            emptyCell.className = 'day-cell empty';
            calendarDays.appendChild(emptyCell);
        }

        // Days of the month
        for (let i = 1; i <= daysInMonth; i++) {
            const dateString = `${YEAR}-${String(currentMonth.index + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            
            const dayCell = document.createElement('div');
            dayCell.className = 'day-cell';
            if (dateString === todayString) {
                dayCell.classList.add('today');
            }
            
            const dayNum = document.createElement('div');
            dayNum.className = 'day-number';
            dayNum.textContent = i;
            dayCell.appendChild(dayNum);
            
            // Find statuses for this day
            const dayStatuses = statuses.filter(s => {
                const isActiveDate = dateString >= s.startDate && dateString <= s.endDate;
                const isNameChecked = !uncheckedNames.has(s.name);
                return isActiveDate && isNameChecked;
            });

            dayStatuses.forEach(s => {
                const badge = document.createElement('div');
                badge.className = 'status-badge';
                badge.style.backgroundColor = STATUS_COLORS[s.status];
                badge.style.color = '#fff'; // Always white to contrast with deep colors
                
                badge.textContent = `${s.name} - ${s.status}`;
                badge.title = `${s.name}: ${s.status}`;
                
                // Allow removing entries
                badge.style.cursor = 'pointer';
                badge.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if(confirm(`Remove ${s.status} for ${s.name}?`)) {
                        statuses = statuses.filter(st => st.id !== s.id);
                        localStorage.setItem('deptStatuses', JSON.stringify(statuses));
                        updateNameFilter();
                        renderCalendar();
                    }
                });

                dayCell.appendChild(badge);
            });
            
            calendarDays.appendChild(dayCell);
        }
    }
});
