<template>
  <div v-if="rickshaw">
    <div class="page-header">
      <div style="display: flex; align-items: center; gap: 16px;">
        <button class="btn btn-ghost" @click="$router.back()">← Back</button>
        <div>
          <h1 class="page-title">{{ rickshaw.plate_number }}</h1>
          <p class="page-subtitle">{{ rickshaw.operator_name || 'Unassigned' }}</p>
        </div>
      </div>
    </div>

    <div class="page-content">
      <!-- Fleet Status Summary -->
      <div class="stats-grid" style="margin-bottom: 28px;">
        <div class="stat-card green">
          <div class="stat-label">Total Collected</div>
          <div class="stat-value">{{ kes(summary.collected) }}</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-label">Expected Total</div>
          <div class="stat-value">{{ kes(summary.expected) }}</div>
        </div>
        <div class="stat-card red">
          <div class="stat-label">Total Deficit</div>
          <div class="stat-value">{{ kes(summary.deficit) }}</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-label">Total Expenses</div>
          <div class="stat-value">{{ kes(summary.expenses) }}</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-label">Net Profit</div>
          <div class="stat-value" :style="{ color: summary.profit >= 0 ? 'var(--green)' : 'var(--red)' }">
            {{ kes(summary.profit) }}
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <div class="tab" :class="{ active: tab === 'remittances' }" @click="tab = 'remittances'">💸 Remittances</div>
        <div class="tab" :class="{ active: tab === 'expenses' }" @click="tab = 'expenses'">🔧 Expenses</div>
        <div class="tab" :class="{ active: tab === 'status' }" @click="tab = 'status'">⚙️ Status</div>
      </div>

      <!-- Remittances Tab -->
      <div v-if="tab === 'remittances'" class="tab-content">
        <div v-if="remittances.length === 0" class="alert alert-info">
          No remittances recorded yet.
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Amount Paid</th><th>Expected</th><th>Deficit/Surplus</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in remittances" :key="r.id">
                <td class="mono">{{ r.payment_date }}</td>
                <td class="mono" style="color:var(--green)">{{ kes(r.amount_paid) }}</td>
                <td class="mono">{{ kes(r.expected_remit) }}</td>
                <td class="mono" :style="{ color: r.deficit > 0 ? 'var(--red)' : 'var(--green)' }">
                  <template v-if="r.deficit > 0">⬇ {{ kes(r.deficit) }}</template>
                  <template v-else-if="r.surplus > 0">⬆ {{ kes(r.surplus) }}</template>
                  <template v-else>✓ Full</template>
                </td>
                <td>
                  <span v-if="r.day_type === 'sunday'" class="badge badge-blue">Sunday</span>
                  <span v-else-if="r.day_type === 'holiday'" class="badge badge-purple">Holiday ½</span>
                  <span v-else class="badge badge-green">Normal</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Expenses Tab -->
      <div v-if="tab === 'expenses'" class="tab-content">
        <div v-if="expenses.length === 0" class="alert alert-info">
          No expenses recorded yet.
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Category</th><th>Description</th><th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in expenses" :key="e.id">
                <td class="mono">{{ e.expense_date }}</td>
                <td><span class="badge" :class="catBadge(e.category)">{{ e.category }}</span></td>
                <td>{{ e.description }}</td>
                <td class="mono" style="color:var(--red)">{{ kes(e.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Status Tab -->
      <div v-if="tab === 'status'" class="tab-content">
        <div class="card">
          <div class="card-title">Update Vehicle Status</div>

          <div class="form-group">
            <label class="form-label">Current Status</label>
            <select v-model="statusForm.status" class="form-control">
              <option value="active">🟢 Active</option>
              <option value="sold">🔴 Sold</option>
              <option value="maintenance">🟡 Under Maintenance</option>
            </select>
          </div>

          <div v-if="statusForm.status !== 'active'" class="form-group">
            <label class="form-label">Notes (reason for status change)</label>
            <textarea v-model="statusForm.notes" class="form-control" placeholder="e.g., Sold to John on 2026-06-02…"></textarea>
          </div>

          <div v-if="statusAlert.msg" :class="['alert','alert-'+statusAlert.type]">{{ statusAlert.msg }}</div>

          <button class="btn btn-primary" @click="updateStatus" :disabled="statusForm.status === (rickshaw.status || 'active')">
            ✓ Update Status
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useMainStore } from '@/stores/main'
import { kes } from '@/utils/mpesa'
import { catBadgeClass } from '@/utils/ui'

const store = useMainStore()
const route = useRoute()

const tab = ref('remittances')
const rickshaw = ref(null)
const statusAlert = reactive({ msg: '', type: 'info' })

const statusForm = reactive({
  status: 'active',
  notes: ''
})

onMounted(() => {
  const rk = store.rickshaws.find(r => r.id === route.params.id)
  if (rk) {
    rickshaw.value = rk
    statusForm.status = rk.status || 'active'
    statusForm.notes = rk.notes || ''
  }
})

const remittances = computed(() =>
  store.remittances.filter(r => r.rickshaw_id === route.params.id)
)

const expenses = computed(() =>
  store.expenses.filter(e => e.rickshaw_id === route.params.id)
)

const summary = computed(() => {
  const collected = remittances.value.reduce((s, r) => s + (r.amount_paid || 0), 0)
  const expected = remittances.value.reduce((s, r) => s + (r.expected_remit || 0), 0)
  const deficit = remittances.value.reduce((s, r) => s + (r.deficit || 0), 0)
  const expTotal = expenses.value.reduce((s, e) => s + (e.amount || 0), 0)
  
  return {
    collected,
    expected,
    deficit,
    expenses: expTotal,
    profit: collected - expTotal
  }
})

async function updateStatus() {
  try {
    await store.updateRickshaw(rickshaw.value.id, {
      status: statusForm.status,
      notes: statusForm.notes
    })
    statusAlert.msg = '✓ Status updated!'
    statusAlert.type = 'success'
    rickshaw.value.status = statusForm.status
    rickshaw.value.notes = statusForm.notes
  } catch (e) {
    statusAlert.msg = '✗ ' + e.message
    statusAlert.type = 'error'
  }
}

function catBadge(cat) {
  return catBadgeClass(cat)
}
</script>
