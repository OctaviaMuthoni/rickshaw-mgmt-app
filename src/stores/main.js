// src/stores/main.js
import { defineStore } from 'pinia';
import { dataConnect } from '../firebase';
// We import the compiled code generated automatically by your Data Connect definitions
import { listRickshaws, createRemittance } from '../dataconnect-generated';

export const useMainStore = defineStore('main', {
  state: () => ({
    rickshaws: [],
    loading: false,
    error: null,
  }),

  actions: {
    // Read from PostgreSQL via Firebase Data Connect
    async fetchRickshaws() {
      this.loading = true;
      try {
        const response = await listRickshaws(dataConnect);
        this.rickshaws = response.data.rickshaws;
      } catch (err) {
        this.error = err.message || 'Failed to fetch rickshaws';
        console.error(err);
      } finally {
        this.loading = false;
      }
    },

    // Write to PostgreSQL via Firebase Data Connect
    async addRemittance(rickshawId, amount, mpesaCode) {
      try {
        await createRemittance(dataConnect, { rickshawId, amount, mpesa: mpesaCode });
        // Refresh local store data after successful submission
        await this.fetchRickshaws();
      } catch (err) {
        this.error = err.message || 'Failed to process remittance';
        throw err;
      }
    }
  }
});