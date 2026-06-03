<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Reports & Analytics</h1>
      <p class="page-subtitle">Profit/loss, deficit analysis and performance charts</p>
    </div>

    <div class="page-content">
      <!-- Date filter -->
      <div class="card" style="margin-bottom:20px;">
      <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;">
        <div>
          <label class="form-label">From Date</label>
          <input type="date" v-model="filter.from" class="form-control" style="width:160px;" />
        </div>
        <div>
          <label class="form-label">To Date</label>
          <input type="date" v-model="filter.to" class="form-control" style="width:160px;" />
        </div>
        <div>
          <label class="form-label">Plate Filter</label>
          <select v-model="filter.plate" class="form-control" style="width:180px;">
            <option value="">All Vehicles</option>
            <option v-for="rk in store.rickshaws" :key="rk.id" :value="rk.plate_number">
              {{ rk.plate_number }}
            </option>
          </select>
        </div>
        <button class="btn btn-ghost btn-sm" @click="clearFilter">Reset</button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs">
      <div class="tab" :class="{ active: tab === 'summary' }" @click="tab = 'summary'">📊 P&L Summary</div>
      <div class="tab" :class="{ active: tab === 'charts' }"  @click="tab = 'charts'">📈 Charts</div>
      <div class="tab" :class="{ active: tab === 'deficits' }" @click="tab = 'deficits'">⚠ Deficits</div>
      <div class="tab" :class="{ active: tab === 'expenses' }" @click="tab = 'expenses'">🔧 Expenses</div>
    </div>

    <!-- ── TAB: P&L Summary ─────────────────────────────────────── -->
    <div v-if="tab === 'summary'">
      <div class="stats-grid" style="margin-bottom:20px;">
        <div class="stat-card green">
          <div class="stat-label">Revenue (Filtered)</div>
          <div class="stat-value">{{ kes(filteredTotals.collected) }}</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-label">Expected Revenue</div>
          <div class="stat-value">{{ kes(filteredTotals.expected) }}</div>
        </div>
        <div class="stat-card red">
          <div class="stat-label">Total Deficit</div>
          <div class="stat-value">{{ kes(filteredTotals.deficit) }}</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-label">Total Expenses</div>
          <div class="stat-value">{{ kes(filteredTotals.expenses) }}</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-label">Net Profit / Loss</div>
          <div class="stat-value" :style="{ color: filteredTotals.net >= 0 ? 'var(--green)' : 'var(--red)' }">
            {{ kes(filteredTotals.net) }}
          </div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Plate</th>
              <th>Operator</th>
              <th>Payments</th>
              <th>Collected</th>
              <th>Expected</th>
              <th>Deficit</th>
              <th>Expenses</th>
              <th>Net P&amp;L</th>
              <th>Perf %</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredPL" :key="row.id">
              <td class="mono" style="color:var(--accent)">{{ row.plate_number }}</td>
              <td>{{ row.operator_name }}</td>
              <td style="text-align:center;">{{ row.payments }}</td>
              <td class="mono" style="color:var(--green)">{{ kes(row.total_collected) }}</td>
              <td class="mono">{{ kes(row.total_expected) }}</td>
              <td class="mono" :style="{ color: row.total_deficit > 0 ? 'var(--red)' : 'var(--text2)' }">
                {{ kes(row.total_deficit) }}
              </td>
              <td class="mono" style="color:var(--accent)">{{ kes(row.total_expenses) }}</td>
              <td class="mono">
                <span :style="{ color: row.net_profit >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }">
                  {{ kes(row.net_profit) }}
                </span>
              </td>
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  <div style="flex:1;background:var(--bg3);border-radius:3px;height:6px;min-width:60px;">
                    <div :style="{
                      width: Math.min(row.perf_pct, 100) + '%',
                      height: '100%',
                      background: perfColor(row.perf_pct),
                      borderRadius: '3px'
                    }"></div>
                  </div>
                  <span :style="{ color: perfColor(row.perf_pct), fontSize: '12px', fontWeight: 700 }">
                    {{ row.perf_pct }}%
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── TAB: Charts ──────────────────────────────────────────── -->
    <div v-if="tab === 'charts'">
      <div class="grid-2" style="gap:20px;">
        <div class="card">
          <div class="card-title">Revenue vs Expected (per rickshaw)</div>
          <div class="chart-box">
            <canvas ref="chartRevRef"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Net Profit / Loss (per rickshaw)</div>
          <div class="chart-box">
            <canvas ref="chartPLRef"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Deficit per Rickshaw</div>
          <div class="chart-box">
            <canvas ref="chartDefRef"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Expenses by Category (All Vehicles)</div>
          <div class="chart-box">
            <canvas ref="chartExpRef"></canvas>
          </div>
        </div>
      </div>
    </div>

    <!-- ── TAB: Deficits ─────────────────────────────────────────── -->
    <div v-if="tab === 'deficits'">
      <div v-if="deficitRows.length === 0" class="alert alert-success">
        🎉 No deficits found for the selected filter.
      </div>
      <div v-else>
        <div class="alert alert-warning">
          {{ deficitRows.length }} underpayment{{ deficitRows.length !== 1 ? 's' : '' }} totalling
          <strong>{{ kes(deficitRows.reduce((s,r) => s + r.deficit, 0)) }}</strong>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Plate</th><th>Operator</th><th>Paid</th><th>Expected</th><th>Deficit</th><th>Day Type</th></tr>
            </thead>
            <tbody>
              <tr v-for="r in deficitRows" :key="r.id">
                <td class="mono">{{ r.payment_date }}</td>
                <td class="mono" style="color:var(--accent)">{{ r.plate_number }}</td>
                <td>{{ r.operator_name }}</td>
                <td class="mono" style="color:var(--green)">{{ kes(r.amount_paid) }}</td>
                <td class="mono">{{ kes(r.expected_remit) }}</td>
                <td class="mono" style="color:var(--red);font-weight:700;">{{ kes(r.deficit) }}</td>
                <td>
                  <span :class="['badge', r.day_type === 'holiday' ? 'badge-purple' : 'badge-amber']">
                    {{ r.day_type }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ── TAB: Expenses ─────────────────────────────────────────── -->
    <div v-if="tab === 'expenses'">
      <div v-if="filteredExpenses.length === 0" class="alert alert-info">No expenses for the selected filter.</div>
      <div v-else>
        <div class="alert alert-warning" style="margin-bottom:16px;">
          Total expenses: <strong>{{ kes(filteredExpenses.reduce((s,e)=>s+e.amount,0)) }}</strong>
          across {{ filteredExpenses.length }} records
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Plate</th><th>Category</th><th>Description</th><th>Amount</th><th>M-Pesa Code</th></tr>
            </thead>
            <tbody>
              <tr v-for="e in filteredExpenses" :key="e.id">
                <td class="mono">{{ e.expense_date }}</td>
                <td class="mono" style="color:var(--accent)">{{ e.plate_number }}</td>
                <td><span class="badge" :class="catBadge(e.category)">{{ e.category }}</span></td>
                <td>{{ e.description }}</td>
                <td class="mono" style="color:var(--red)">{{ kes(e.amount) }}</td>
                <td class="mono" style="font-size:12px;color:var(--text3);">{{ e.mpesa_code || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { useMainStore } from '@/stores/main'
import { kes } from '@/utils/mpesa'
import { catBadgeClass, perfColor } from '@/utils/ui'
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const store = useMainStore()
const tab   = ref('summary')

const filter = reactive({ from: '', to: '', plate: '' })

function clearFilter() {
  filter.from = ''; filter.to = ''; filter.plate = ''
}

// ── Filtered remittances ─────────────────────────────────────
const filteredRems = computed(() =>
  store.remittances.filter(r => {
    if (filter.plate && r.plate_number !== filter.plate) return false
    if (filter.from  && r.payment_date < filter.from)   return false
    if (filter.to    && r.payment_date > filter.to)     return false
    return true
  })
)

const filteredExpenses = computed(() =>
  store.expenses.filter(e => {
    if (filter.plate && e.plate_number !== filter.plate) return false
    if (filter.from  && e.expense_date < filter.from)   return false
    if (filter.to    && e.expense_date > filter.to)     return false
    return true
  })
)

const filteredPL = computed(() => {
  return store.rickshaws.map(rk => {
    const rems = filteredRems.value.filter(r => r.rickshaw_id === rk.id)
    const exps = filteredExpenses.value.filter(e => e.rickshaw_id === rk.id)
    const collected  = rems.reduce((s,r) => s + r.amount_paid, 0)
    const expected   = rems.reduce((s,r) => s + r.expected_remit, 0)
    const deficit    = rems.reduce((s,r) => s + r.deficit, 0)
    const expenses   = exps.reduce((s,e) => s + e.amount, 0)
    const net        = collected - expenses
    const perf_pct   = expected > 0 ? Math.round(collected / expected * 10000) / 100 : 0
    return {
      ...rk,
      payments: rems.length,
      total_collected: collected, total_expected: expected,
      total_deficit: deficit, total_expenses: expenses,
      net_profit: net, perf_pct
    }
  })
})

const filteredTotals = computed(() => {
  const rows = filteredPL.value
  return {
    collected: rows.reduce((s,r) => s + r.total_collected, 0),
    expected:  rows.reduce((s,r) => s + r.total_expected,  0),
    deficit:   rows.reduce((s,r) => s + r.total_deficit,   0),
    expenses:  rows.reduce((s,r) => s + r.total_expenses,  0),
    net:       rows.reduce((s,r) => s + r.net_profit,      0)
  }
})

const deficitRows = computed(() =>
  filteredRems.value.filter(r => r.deficit > 0)
    .sort((a,b) => b.deficit - a.deficit)
)

// ── Charts ────────────────────────────────────────────────────
const chartRevRef = ref(null)
const chartPLRef  = ref(null)
const chartDefRef = ref(null)
const chartExpRef = ref(null)

let charts = {}

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#8b92a8', font: { family: 'Syne' } } } },
  scales: {
    x: { ticks: { color: '#8b92a8', font: { family: 'DM Mono', size: 11 } }, grid: { color: '#2d3448' } },
    y: { ticks: { color: '#8b92a8', font: { family: 'DM Mono', size: 11 } }, grid: { color: '#2d3448' } }
  }
}

function drawCharts() {
  if (tab.value !== 'charts') return
  nextTick(() => {
    const labels = filteredPL.value.map(r => r.plate_number)

    // Destroy previous
    Object.values(charts).forEach(c => c.destroy())
    charts = {}

    // Revenue chart
    if (chartRevRef.value) {
      charts.rev = new Chart(chartRevRef.value, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Collected', data: filteredPL.value.map(r => r.total_collected), backgroundColor: 'rgba(45,212,160,0.7)', borderRadius: 4 },
            { label: 'Expected',  data: filteredPL.value.map(r => r.total_expected),  backgroundColor: 'rgba(245,166,35,0.5)', borderRadius: 4 }
          ]
        },
        options: { ...CHART_OPTS }
      })
    }

    // P&L chart
    if (chartPLRef.value) {
      charts.pl = new Chart(chartPLRef.value, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Net Profit/Loss',
            data: filteredPL.value.map(r => r.net_profit),
            backgroundColor: filteredPL.value.map(r => r.net_profit >= 0 ? 'rgba(45,212,160,0.7)' : 'rgba(242,87,87,0.7)'),
            borderRadius: 4
          }]
        },
        options: { ...CHART_OPTS }
      })
    }

    // Deficit chart
    if (chartDefRef.value) {
      charts.def = new Chart(chartDefRef.value, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Total Deficit',
            data: filteredPL.value.map(r => r.total_deficit),
            backgroundColor: 'rgba(242,87,87,0.7)',
            borderRadius: 4
          }]
        },
        options: { ...CHART_OPTS }
      })
    }

    // Expenses by category (doughnut)
    if (chartExpRef.value) {
      const catMap = {}
      filteredExpenses.value.forEach(e => {
        catMap[e.category] = (catMap[e.category] || 0) + e.amount
      })
      charts.exp = new Chart(chartExpRef.value, {
        type: 'doughnut',
        data: {
          labels: Object.keys(catMap),
          datasets: [{
            data: Object.values(catMap),
            backgroundColor: ['#f5a623','#4d9fff','#2dd4a0','#9b72f0','#f25757'],
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#8b92a8', font: { family: 'Syne' }, padding: 14 } }
          }
        }
      })
    }
  })
}

watch(tab, drawCharts)
watch([filteredPL, filteredExpenses], drawCharts, { deep: true })

function catBadge(cat) {
  return catBadgeClass(cat)
}
</script>
