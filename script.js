// Konstanta
const CATEGORIES = {
    income: ['Gaji', 'Bonus', 'Lainnya'],
    expense: ['Makanan', 'Transportasi', 'Tagihan', 'Belanja', 'Lainnya']
};

// Elemen DOM
const appContainer = document.getElementById('app-container');
const monthSelect = document.getElementById('month-select');
const yearSelect = document.getElementById('year-select');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const netBalanceEl = document.getElementById('net-balance');
const entriesTable = document.getElementById('entries-table').querySelector('tbody');
const entryForm = document.getElementById('entry-form');
const entryModal = new bootstrap.Modal(document.getElementById('entry-modal'));
const searchInput = document.getElementById('search-input');
const filterCategory = document.getElementById('filter-category');
const downloadExcelBtn = document.getElementById('download-excel');

// Variabel global
let currentMonth = new Date().getMonth() + 1;
let currentYear = new Date().getFullYear();
let editingIndex = -1;

// Inisialisasi
document.addEventListener('DOMContentLoaded', () => {
    populateSelectors();
    loadData();
    updateCharts();
    updateTable();
    updateSummaries();
});

// Pemilih bulan/tahun
function populateSelectors() {
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    months.forEach((month, index) => {
        const option = document.createElement('option');
        option.value = index + 1;
        option.textContent = month;
        if (index + 1 === currentMonth) option.selected = true;
        monthSelect.appendChild(option);
    });

    for (let year = 2020; year <= 2030; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        if (year === currentYear) option.selected = true;
        yearSelect.appendChild(option);
    }

    // Kategori
    const allCategories = [...new Set([...CATEGORIES.income, ...CATEGORIES.expense])];
    allCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        filterCategory.appendChild(option);
    });
}

monthSelect.addEventListener('change', () => {
    currentMonth = parseInt(monthSelect.value);
    loadData();
    updateCharts();
    updateTable();
    updateSummaries();
});

yearSelect.addEventListener('change', () => {
    currentYear = parseInt(yearSelect.value);
    loadData();
    updateCharts();
    updateTable();
    updateSummaries();
});

// Data handling
function getDataKey() {
    return `financeData_${currentYear}-${String(currentMonth).padStart(2, '0')}`;
}

function loadData() {
    const key = getDataKey();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function saveData(data) {
    const key = getDataKey();
    localStorage.setItem(key, JSON.stringify(data));
}

// Form entri
entryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('entry-date').value;
    const type = document.getElementById('entry-type').value;
    const amount = parseFloat(document.getElementById('entry-amount').value);
    const category = document.getElementById('entry-category').value;
    const description = document.getElementById('entry-description').value;

    if (amount <= 0) {
        alert('Jumlah harus positif!');
        return;
    }

    const entry = { date, type, amount, category, description };
    const data = loadData();

    if (editingIndex >= 0) {
        data[editingIndex] = entry;
        editingIndex = -1;
    } else {
        data.push(entry);
    }

    saveData(data);
    updateTable();
    updateSummaries();
    updateCharts();
    entryModal.hide();
    entryForm.reset();
    document.getElementById('entry-date').value = new Date().toISOString().split('T')[0];
});

document.getElementById('entry-type').addEventListener('change', () => {
    const type = document.getElementById('entry-type').value;
    const categorySelect = document.getElementById('entry-category');
    categorySelect.innerHTML = '';
    CATEGORIES[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });
});

// Tabel dan aksi
function updateTable() {
    const data = loadData();
    const searchTerm = searchInput.value.toLowerCase();
    const filterCat = filterCategory.value;
    entriesTable.innerHTML = '';

    data.forEach((entry, index) => {
        if ((searchTerm && !entry.description.toLowerCase().includes(searchTerm) && !entry.category.toLowerCase().includes(searchTerm)) ||
            (filterCat && entry.category !== filterCat)) {
            return;
        }

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${entry.date}</td>
            <td>${entry.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</td>
            <td>Rp ${entry.amount.toLocaleString()}</td>
            <td>${entry.category}</td>
            <td>${entry.description}</td>
            <td>
                <button class="btn btn-sm btn-warning me-2" onclick="editEntry(${index})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteEntry(${index})">Hapus</button>
            </td>
        `;
        entriesTable.appendChild(row);
    });
}

function editEntry(index) {
    const data = loadData();
    const entry = data[index];
    document.getElementById('entry-date').value = entry.date;
    document.getElementById('entry-type').value = entry.type;
    document.getElementById('entry-amount').value = entry.amount;
    document.getElementById('entry-category').value = entry.category;
    document.getElementById('entry-description').value = entry.description;
    editingIndex = index;
    document.getElementById('modal-title').textContent = 'Edit Entri';
    entryModal.show();
}

function deleteEntry(index) {
    if (confirm('Apakah Anda yakin ingin menghapus entri ini?')) {
        const data = loadData();
        data.splice(index, 1);
        saveData(data);
        updateTable();
        updateSummaries();
        updateCharts();
    }
}

// Pencarian dan filter
searchInput.addEventListener('input', updateTable);
filterCategory.addEventListener('change', updateTable);

// Ringkasan
function updateSummaries() {
    const data = loadData();
    let totalIncome = 0;
    let totalExpense = 0;

    data.forEach(entry => {
        if (entry.type === 'income') {
            totalIncome += entry.amount;
        } else {
            totalExpense += entry.amount;
        }
    });

    totalIncomeEl.textContent = `Rp ${totalIncome.toLocaleString()}`;
    totalExpenseEl