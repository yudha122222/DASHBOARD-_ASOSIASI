// Ambil data dari API dengan filter
function fetchBundlingData(filters = {}) {
  let url = '/api/bundling?';
  if (filters.confidence) url += `confidence=${filters.confidence}&`;
  if (filters.product) url += `product=${filters.product}&`;
  if (filters.liftMin !== undefined) url += `liftMin=${filters.liftMin}&`;

  fetch(url)
    .then(res => res.json())
    .then(data => renderBundlingCards(data))
    .catch(err => console.error('Error fetching bundling data:', err));
}

// Render bundling card ke UI
function renderBundlingCards(data) {
  const container = document.getElementById('bundlingResults');
  container.innerHTML = ''; // reset isi

  if (data.length === 0) {
    container.innerHTML = '<p class="text-gray-500">Tidak ada hasil sesuai filter.</p>';
    return;
  }

  data.forEach(rule => {
    const card = document.createElement('div');
    card.className = "bg-white shadow p-4 rounded mb-4";

    card.innerHTML = `
      <h2 class="text-lg font-semibold">Bundling Rekomendasi</h2>
      <p class="mt-2 text-sm">Jika pelanggan membeli:</p>
      <ul class="list-disc ml-5 text-sm text-gray-700">
        ${rule.antecedents.map(item => `<li>${item}</li>`).join('')}
      </ul>
      <p class="mt-2 text-sm">Disarankan juga membeli:</p>
      <ul class="list-disc ml-5 text-sm text-green-700">
        ${rule.consequents.map(item => `<li>${item}</li>`).join('')}
      </ul>
      <p class="mt-2 text-xs text-gray-500">
        Confidence: ${(rule.confidence * 100).toFixed(1)}% | Lift: ${rule.lift.toFixed(2)}
      </p>
    `;
    container.appendChild(card);
  });
}

// Event handler filter
function updateConfidence(value) {
  document.getElementById('confidenceValue').textContent = value;
  fetchBundlingData({ confidence: value });
}

function filterByProduct(product) {
  fetchBundlingData({ product });
}

function toggleLiftFilter(checked) {
  fetchBundlingData({ liftMin: checked ? 1 : 0 });
}

// Load awal
document.addEventListener('DOMContentLoaded', () => {
  fetchBundlingData(); // ambil data default
});