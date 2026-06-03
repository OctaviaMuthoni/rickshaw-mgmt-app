<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Record Expense</h1>
      <p class="page-subtitle">Log maintenance, legal, fuel or other costs per vehicle</p>
    </div>

    <div class="page-content">
      <div class="grid-2" style="align-items:start;">
      <!-- Form -->
      <div class="card">
        <div class="card-title">New Expense Entry</div>

        <div class="form-group">
          <label class="form-label">Rickshaw Plate Number</label>
          <select v-model="form.plate" class="form-control">
            <option value="">— Select plate —</option>
            <option v-for="rk in store.rickshaws" :key="rk.id" :value="rk.plate_number">
              {{ rk.plate_number }} · {{ rk.operator_name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Category</label>
          <select v-model="form.category" class="form-control">
            <option value="maintenance">🔧 Maintenance</option>
            <option value="legal">📋 Legal / Permits</option>
            <option value="fuel">⛽ Fuel</option>
            <option value="insurance">🛡 Insurance</option>
            <option value="other">📦 Other</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Description</label>
          <input
            v-model="form.description"
            class="form-control"
            placeholder="e.g. Rear tyre replacement, County permit renewal…"
          />
        </div>

        <div class="form-group">
          <label class="form-label">
            M-Pesa Confirmation Message
            <span style="color:var(--text3);font-weight:400;font-size:11px;">(optional — paste if paid via M-Pesa)</span>
          </label>
          <textarea
            v-model="form.mpesaRaw"
            class="form-control"
            placeholder="SHJ9001AAA Confirmed. Ksh1500 sent to TYRE CENTRE 0700000001 on 18/5/26 at 2:00 PM"
            @input="parseSms"
          ></textarea>
        </div>

        <!-- Parse preview -->
        <div v-if="parsed.code || parsed.amount" class="parse-preview" style="margin-bottom:16px;">
          <div class="parse-row">
            <span class="parse-key">Transaction Code</span>
            <span class="parse-val" :class="parsed.code ? 'ok' : 'warn'">
              {{ parsed.code || '⚠ Not found' }}
            </span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Amount</span>
            <span class="parse-val" :class="parsed.amount ? 'ok' : 'warn'">
              {{ parsed.amount ? kes(parsed.amount) : '⚠ Not found' }}
            </span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Date</span>
            <span class="parse-val" :class="parsed.date ? 'ok' : 'warn'">
              {{ parsed.date ? fmtDate(parsed.date) : '⚠ Not found' }}
            </span>
          </div>
        </div>

        <!-- Manual amount + date (when no M-Pesa or override needed) -->
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Amount (KES) <span v-if="parsed.amount" style="color:var(--green);font-size:11px;">← auto-filled</span></label>
            <input
              v-model.number="form.manualAmount"
              type="number"
              min="0"
              class="form-control"
              placeholder="0.00"
            />
          </div>
          <div class="form-group">
            <label class="form-label">Expense Date <span v-if="parsed.date" style="color:var(--green);font-size:11px;">← auto-filled</span></label>
            <input v-model="form.manualDate" type="date" class="form-control" />
          </div>
        </div>

        <div v-if="alert.msg" :class="['alert', 'alert-' + alert.type]">{{ alert.msg }}</div>

        <button
          class="btn btn-primary"
          :disabled="!canSave || saving"
          @click="saveRecord"
          style="width:100%"
        >
          {{ saving ? 'Saving…' : '💾 Save Expense' }}
        </button>
      </div>

      <!-- Expense history for selected plate -->
      <div>
        <div class="card">
          <div class="card-title">
            {{ form.plate ? form.plate + ' — Expense History' : 'Select a plate to see expenses' }}
          </div>

          <div v-if="!form.plate" class="alert alert-info">Select a plate number to view its expenses.</div>

          <div v-else-if="plateExpenses.length === 0" style="color:var(--text2);font-size:14px;">
            No expenses recorded for this vehicle.
          </div>

          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr>
              </thead>
              <tbody>
                <tr v-for="e in plateExpenses" :key="e.id">
                  <td class="mono" style="font-size:12px;">{{ e.expense_date }}</td>
                  <td>
                    <span class="badge" :class="catBadge(e.category)">{{ e.category }}</span>
                  </td>
                  <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" :title="e.description">
                    {{ e.description }}
                  </td>
                  <td class="mono" style="color:var(--red);">{{ kes(e.amount) }}</td>
                  <td>
                    <button class="btn btn-danger btn-sm" @click="deleteExp(e.id)">🗑</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Category breakdown -->
        <div v-if="form.plate && plateExpenses.length" class="card" style="margin-top:14px;">
          <div class="card-title">Breakdown by Category</div>
          <div v-for="(total, cat) in catBreakdown" :key="cat" class="parse-row">
            <span class="parse-key">
              <span class="badge" :class="catBadge(cat)" style="font-size:10px;">{{ cat }}</span>
            </span>
            <span class="parse-val warn">{{ kes(total) }}</span>
          </div>
          <div class="parse-row" style="border-top:1px solid var(--border);margin-top:6px;padding-top:10px;">
            <span style="font-family:'Syne',sans-serif;font-weight:700;font-size:13px;">Total</span>
            <span class="parse-val warn">{{ kes(Object.values(catBreakdown).reduce((a,b)=>a+b,0)) }}</span>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useMainStore } from '@/stores/main'
import { parseMpesa, kes, toDateKey } from '@/utils/mpesa'
const store = useMainStore()

const form = reactive({
  plate: '', category: 'maintenance', description: '',
  mpesaRaw: '', manualAmount: '', manualDate: ''
})
const saving = ref(false)
const alert  = reactive({ msg: '', type: 'info' })

const parsed = reactive({ code: null, amount: null, date: null })

function parseSms() {
  const r = parseMpesa(form.mpesaRaw)
  parsed.code   = r.code
  parsed.amount = r.amount
  parsed.date   = r.date
  if (r.amount) form.manualAmount = r.amount
  if (r.date)   form.manualDate   = toDateKey(r.date)
}

const canSave = computed(() =>
  form.plate && form.description && form.manualAmount > 0 && form.manualDate
)

async function saveRecord() {
  if (!canSave.value) return
  saving.value = true
  alert.msg = ''

  try {
    const rk = store.rickshaws.find(r => r.plate_number === form.plate)
    await store.saveExpense({
      plate_number:  form.plate,
      rickshaw_id:   rk?.id || '',
      description:   form.description,
      category:      form.category,
      mpesa_message: form.mpesaRaw || null,
      mpesa_code:    parsed.code || null,
      amount:        Number(form.manualAmount),
      expense_date:  new Date(form.manualDate)
    })

    alert.msg  = '✓ Expense saved!'
    alert.type = 'success'
    form.mpesaRaw    = ''
    form.manualAmount = ''
    form.description = ''
    Object.assign(parsed, { code: null, amount: null, date: null })
  } catch (e) {
    alert.msg  = '✗ Error: ' + e.message
    alert.type = 'error'
  } finally {
    saving.value = false
  }
}

async function deleteExp(id) {
  if (confirm('Delete this expense?')) await store.deleteExpense(id)
}

const plateExpenses = computed(() =>
  store.expenses.filter(e => e.plate_number === form.plate)
)

const catBreakdown = computed(() => {
  const m = {}
  plateExpenses.value.forEach(e => {
    m[e.category] = (m[e.category] || 0) + e.amount
  })
  return m
})

function catBadge(cat) {
  return catBadgeClass(cat)
}

function fmtDate(d) {
  return formatDate(d)
}
</script>
