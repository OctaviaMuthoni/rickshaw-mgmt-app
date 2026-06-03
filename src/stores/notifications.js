import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useNotificationStore = defineStore('notifications', () => {
  const notifications = ref([])

  function add(message, type = 'success') {
    const id = Date.now()
    notifications.value.push({ id, message, type })
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
      remove(id)
    }, 4000)
  }

  function remove(id) {
    notifications.value = notifications.value.filter(n => n.id !== id)
  }

  function success(msg) { add(msg, 'success') }
  function error(msg) { add(msg, 'error') }
  function info(msg) { add(msg, 'info') }

  return {
    notifications, success, error, info, remove
  }
})