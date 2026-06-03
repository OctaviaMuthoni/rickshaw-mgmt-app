<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Dashboard</h1>
      <p class="page-subtitle">Live fleet overview — {{ today }}</p>
    </div>

    <div class="page-content">
      <!-- Summary stats -->
      <div class="stats-grid">
      <div class="stat-card green">
        <div class="stat-label">Total Collected</div>
        <div class="stat-value">{{ kesShort(totals.collected) }}</div>
        <div class="stat-sub">All time</div>
      </div>
      <div class="stat-card amber">
        <div class="stat-label">Expected Total</div>
        <div class="stat-value">{{ kesShort(totals.expected) }}</div>
        <div class="stat-sub">All time</div>
      </div>
      <div class="stat-card red">
        <div class="stat-label">Total Deficit</div>
        <div class="stat-value">{{ kesShort(totals.deficit) }}</div>
        <div class="stat-sub">Shortfalls across fleet</div>
      </div>
      <div class="stat-card blue">
        <div class="stat-label">Total Expenses</div>
        <div class="stat-value">{{ kesShort(totals.expenses) }}</div>
        <div class="stat-sub">Maintenance & legal</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-label">Net Profit</div>
        <div class="stat-value" :style="{ color: totals.profit >= 0 ? 'var(--green)' : 'var(--red)' }">
          {{ kesShort(totals.profit) }}
        </div>
        <div class="stat-sub">Collected − expenses</div>
      </div>
    </div>

    <!-- Calendar and Revenue Chart -->
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:20px;margin-bottom:20px;">
      <!-- Calendar -->
      <div class="card">
        <div class="card-title">📅 Calendar</div>
        <div class="calendar-wrapper">
          <div class="calendar-header">
            <button @click="prevMonth" class="calendar-nav">&lt;</button>
            <span class="calendar-month">{{ calendarMonthDisplay }}</span>
            <button @click="nextMonth" class="calendar-nav">&gt;</button>
          </div>
          <div class="calendar-weekdays">
            <div v-for="day in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="day" class="weekday">{{ day }}</div>
          </div>
          <div class="calendar-days">
            <div
              v-for="day in calendarDays"
              :key="day.id"
              :class="['calendar-day', { 'other-month': !day.isCurrentMonth, 'today': day.isToday, 'selected': day.isSelected }]"
              @click="selectDate(day.date)"
            >
              {{ day.date.getDate() }}
            </div>
          </div>
        </div>
      </div>

      <!-- Revenue Line Chart -->
      <div class="card">
        <div class="card-title">💰 Revenue Trends (Last 30 Days)</div>
        <div v-if="chartData.labels.length > 0" class="chart-container">
          <Line :data="chartData" :options="chartOptions" />
        </div>
        <div v-else style="color:var(--text2);font-size:14px;padding:20px;text-align:center;">
          No revenue data available yet.
        </div>
      </div>
    </div>

    <!-- Recent remittances -->
    <div class="card" style="margin-top:8px;">
      <div class="card-title">Recent Remittances (Last 10)</div>
      <div v-if="recentRems.length === 0" style="color:var(--text2);font-size:14px;">No records yet.</div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Rickshaw</th>
              <th>Operator</th>
              <th>Paid</th><th>Expected</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in recentRems" :key="r.id">
              <td class="mono">{{ r.payment_date }}</td>
              <td>
                <div class="cell-with-image">
                  <img :src="r.rickshaw_image || 'https://via.placeholder.com/40x30?text=Tuk'" class="table-img" />
                  <div class="info-stack">
                    <span class="mono primary-text">{{ r.plate_number }}</span>
                    <span class="sub-text">Chassis: {{ r.chassis_number || 'N/A' }}</span>
                  </div>
                </div>
              </td>
              <td>
                <div class="cell-with-image">
                  <img :src="r.operator_avatar || 'https://via.placeholder.com/32'" class="avatar-img" />
                  <div class="info-stack">
                    <span class="primary-text">{{ r.operator_name }}</span>
                    <span class="sub-text">Lic: {{ r.license_number || 'Expiring' }}</span>
                  </div>
                </div>
              </td>
              <td class="mono" style="color:var(--green)">{{ kes(r.amount_paid) }}</td>
              <td class="mono">{{ kes(r.expected_remit) }}</td>
              <td>
                <span v-if="r.day_type === 'sunday'"  class="badge badge-blue">Sunday</span>
                <span v-else-if="r.day_type === 'holiday'" class="badge badge-purple">Holiday ½</span>
                <span v-else-if="r.deficit > 0"       class="badge badge-red">Deficit {{ kes(r.deficit) }}</span>
                <span v-else-if="r.surplus > 0"       class="badge badge-green">Surplus {{ kes(r.surplus) }}</span>
                <span v-else                           class="badge badge-green">Full ✓</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, reactive } from 'vue'
import { useMainStore } from '@/stores/main'
import { kes } from '@/utils/mpesa'
import { useNotificationStore } from '@/stores/notifications'
import { Line } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'
import { format, addDays, subDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, startOfToday, addMonths, subMonths, parseISO } from 'date-fns'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

const store = useMainStore()
const notify = useNotificationStore()
const calendarMonth = ref(new Date())
const selectedDate = ref(startOfToday())
const loading = ref(true)

// Fetch real data from MySQL via our Node server
onMounted(async () => {
  try {
    const data = await apiJson('/api/dashboard')
    store.remittances = data.recent || []
    if (data.stats) {
      store.stats = data.stats
    }
  } catch (err) {
    notify.error(err.message)
  } finally {
    loading.value = false
  }
})

const today = computed(() => 
  new Date().toLocaleDateString('en-KE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
)

const calendarMonthDisplay = computed(() => 
  format(calendarMonth.value, 'MMMM yyyy')
)

const kesShort = v => {
  const n = Number(v || 0)
  if (Math.abs(n) >= 1000) return 'KES ' + (n / 1000).toFixed(1) + 'k'
  return kes(n)
}

const totals = computed(() => {
  // Fallback to store.stats if the profitLoss array isn't populated yet
  const s = store.stats || {}
  return {
    collected: s.total_collected || 0,
    expected:  s.total_expected || 0,
    deficit:   s.total_deficit || 0,
    expenses:  s.total_expenses || 0,
    profit:    (s.total_collected || 0) - (s.total_expenses || 0)
  }
})

const recentRems = computed(() => 
  [...store.remittances]
    .sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date))
    .slice(0, 10)
)

// Calendar logic
const calendarDays = computed(() => {
  const firstDay = startOfMonth(calendarMonth.value)
  const lastDay = endOfMonth(calendarMonth.value)
  const daysInMonth = eachDayOfInterval({ start: firstDay, end: lastDay })
  
  const firstDayOfWeek = firstDay.getDay()
  const days = []
  
  // Add days from previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    days.push({
      date: subDays(firstDay, i + 1),
      isCurrentMonth: false,
      isToday: false,
      isSelected: false,
      id: `prev-${i}`
    })
  }
  
  // Add current month days
  daysInMonth.forEach((date, idx) => {
    days.push({
      date,
      isCurrentMonth: true,
      isToday: isSameDay(date, new Date()),
      isSelected: isSameDay(date, selectedDate.value),
      id: `current-${idx}`
    })
  })
  
  // Add days from next month to fill the grid
  const remainingDays = 42 - days.length
  for (let i = 0; i < remainingDays; i++) {
    days.push({
      date: addDays(lastDay, i + 1),
      isCurrentMonth: false,
      isToday: false,
      isSelected: false,
      id: `next-${i}`
    })
  }
  
  return days
})

function prevMonth() {
  calendarMonth.value = subMonths(calendarMonth.value, 1)
}

function nextMonth() {
  calendarMonth.value = addMonths(calendarMonth.value, 1)
}

function selectDate(date) {
  selectedDate.value = date
}

// Revenue chart logic
const chartData = computed(() => {
  const last30Days = []
  for (let i = 29; i >= 0; i--) {
    last30Days.push(subDays(new Date(), i))
  }
  
  const labels = last30Days.map(d => format(d, 'MMM d'))
  
  // Group remittances by rickshaw and date
  const rickshawRevenue = {}
  
  store.remittances.forEach(rem => {
    const remDate = new Date(rem.payment_date + 'T00:00:00')
    const isInRange = last30Days.some(d => isSameDay(d, remDate))
    
    if (isInRange) {
      if (!rickshawRevenue[rem.plate_number]) {
        rickshawRevenue[rem.plate_number] = {}
        last30Days.forEach(d => {
          rickshawRevenue[rem.plate_number][format(d, 'MMM d')] = 0
        })
      }
      const dateLabel = format(remDate, 'MMM d')
      rickshawRevenue[rem.plate_number][dateLabel] += rem.amount_paid
    }
  })
  
  // Generate colors for each rickshaw
  const colors = [
    '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6',
    '#ec4899', '#14b8a6', '#f97316', '#06b6d4', '#84cc16'
  ]
  
  const datasets = Object.keys(rickshawRevenue).map((plate, idx) => ({
    label: plate,
    data: last30Days.map(d => rickshawRevenue[plate][format(d, 'MMM d')] || 0),
    borderColor: colors[idx % colors.length],
    backgroundColor: colors[idx % colors.length] + '20',
    tension: 0.4,
    fill: false,
    pointRadius: 3,
    pointHoverRadius: 5
  }))
  
  return { labels, datasets }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: 'var(--text)',
        padding: 15,
        font: { size: 12 }
      }
    },
    tooltip: {
      backgroundColor: 'rgba(0,0,0,0.8)',
      titleColor: '#fff',
      bodyColor: '#fff',
      borderColor: 'rgba(255,255,255,0.2)',
      borderWidth: 1,
      padding: 10,
      displayColors: true
    }
  },
  scales: {
    y: {
      ticks: { color: 'var(--text2)', font: { size: 11 } },
      grid: { color: 'rgba(128,128,128,0.1)' },
      title: { display: true, text: 'Revenue (KES)', color: 'var(--text2)' }
    },
    x: {
      ticks: { color: 'var(--text2)', font: { size: 11 } },
      grid: { display: false }
    }
  }
}

function perfColor(pct) {
  if (pct >= 95) return 'var(--green)'
  if (pct >= 70) return 'var(--accent)'
  return 'var(--red)'
}
</script>
