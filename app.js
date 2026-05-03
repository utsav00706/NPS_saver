document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('calculator-form');
    const basicSalaryInput = document.getElementById('basic-salary');
    const allowancesInput = document.getElementById('allowances');
    const employeeEpfInput = document.getElementById('employee-epf');
    const employeeEwfInput = document.getElementById('employee-ewf');
    const employerNpsInput = document.getElementById('employer-nps');
    const stateSelect = document.getElementById('state-select');
    const btnCalcNps = document.getElementById('btn-calc-nps');

    // Display Elements - Card A
    const aTax = document.getElementById('a-tax');
    const aEpf = document.getElementById('a-epf');
    const aMonthlyInHand = document.getElementById('a-monthly-in-hand');
    const aEffectiveMonthly = document.getElementById('a-effective-monthly');

    // Display Elements - Card B
    const bTax = document.getElementById('b-tax');
    const bSavings = document.getElementById('b-savings');
    const bMonthlyInHand = document.getElementById('b-monthly-in-hand');
    const bEffectiveMonthly = document.getElementById('b-effective-monthly');

    // Summary Elements
    const wealthGainAmount = document.getElementById('wealth-gain-amount');
    const summaryMessage = document.getElementById('summary-message');

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    };

    // Auto-calculate NPS button
    btnCalcNps.addEventListener('click', () => {
        const basic = parseFloat(basicSalaryInput.value) || 0;
        employerNpsInput.value = Math.round(basic * 0.14);
        calculate();
    });

    // Event listeners for inputs
    const inputs = [basicSalaryInput, allowancesInput, employeeEpfInput, employeeEwfInput, employerNpsInput, stateSelect];
    inputs.forEach(input => {
        input.addEventListener('input', calculate);
        input.addEventListener('change', calculate);
    });

    function computeTax(income, state) {
        let tax = 0;

        if (income <= 400000) tax = 0;
        else if (income <= 800000) tax = (income - 400000) * 0.05;
        else if (income <= 1200000) tax = 20000 + (income - 800000) * 0.10;
        else if (income <= 1600000) tax = 60000 + (income - 1200000) * 0.15;
        else if (income <= 2000000) tax = 120000 + (income - 1600000) * 0.20;
        else if (income <= 2400000) tax = 200000 + (income - 2000000) * 0.25;
        else tax = 300000 + (income - 2400000) * 0.30;

        // Rebate
        let rebate = Math.min(tax, 60000);
        if (income > 1200000) rebate = 0;

        tax = tax - rebate;

        // Marginal relief
        if (income > 1200000) {
            const marginalRelief = income - 1200000;
            if (tax > marginalRelief) {
                tax = marginalRelief;
            }
        }
        
        if (tax < 0) tax = 0;
        
        // Cess
        tax = tax * 1.04;

        // PT
        const PT_RULES = {
            "Kerala": { threshold: 24000, maxPT: 2500 },
            "Maharashtra": { threshold: 250000, maxPT: 2500 },
            "Karnataka": { threshold: 250000, maxPT: 2500 },
            "Tamil Nadu": { threshold: 42000, maxPT: 2500 },
            "Telangana": { threshold: 250000, maxPT: 2500 },
            "Andhra Pradesh": { threshold: 250000, maxPT: 2500 },
            "West Bengal": { threshold: 250000, maxPT: 2500 },
            "Gujarat": { threshold: 250000, maxPT: 2500 },
            "Madhya Pradesh": { threshold: 225000, maxPT: 2500 }
        };

        let pt = 0;

        if (state !== "Others" && PT_RULES[state]) {
            if (income >= PT_RULES[state].threshold) {
                pt = PT_RULES[state].maxPT;
            }
        }

        return Math.round(tax + pt);
    }

    function calculate() {
        // Read Inputs and ensure non-negative
        let basic = Math.max(0, parseFloat(basicSalaryInput.value) || 0);
        let allowances = Math.max(0, parseFloat(allowancesInput.value) || 0);
        let epf = Math.max(0, parseFloat(employeeEpfInput.value) || 0);
        let ewf = Math.max(0, parseFloat(employeeEwfInput.value) || 0);
        let nps = Math.max(0, parseFloat(employerNpsInput.value) || 0);
        const state = stateSelect.value;

        // Validation: Employer NPS cannot exceed 14% of basic
        const maxNps = Math.round(basic * 0.14);
        if (nps > maxNps) {
            nps = maxNps;
            // Update input UI to reflect the corrected maximum
            employerNpsInput.value = nps;
        }

        // Both employee and employer matching contribution for EPF
        const totalAnnualEpf = epf * 2;

        const grossSalary = basic + allowances;
        
        // Taxable Income 1 (after standard deduction)
        let income1 = grossSalary > 75000 ? (grossSalary - 75000) : 0;
        
        // Taxable Income 2 (after NPS employer deduction)
        let income2 = income1 > nps ? (income1 - nps) : 0;

        // --- Card A: Standard Scenario (No NPS) ---
        const taxA = computeTax(income1, state);
        
        const monthlyInHandA = (grossSalary - taxA - epf - ewf) / 12;
        const effectiveMonthlyA = monthlyInHandA + (totalAnnualEpf / 12);

        // Update UI Card A
        aTax.textContent = formatCurrency(taxA);
        aEpf.textContent = formatCurrency(totalAnnualEpf);
        aMonthlyInHand.textContent = formatCurrency(monthlyInHandA);
        aEffectiveMonthly.textContent = formatCurrency(effectiveMonthlyA);

        // --- Card B: Optimized Scenario (With Employer NPS) ---
        const taxB = computeTax(income2, state);

        const totalSavingsB = totalAnnualEpf + nps;
        const monthlyInHandB = (grossSalary - taxB - epf - ewf - nps) / 12;
        const effectiveMonthlyB = monthlyInHandB + (totalSavingsB / 12);

        // Update UI Card B
        bTax.textContent = formatCurrency(taxB);
        bSavings.textContent = formatCurrency(totalSavingsB);
        bMonthlyInHand.textContent = formatCurrency(monthlyInHandB);
        bEffectiveMonthly.textContent = formatCurrency(effectiveMonthlyB);

        // --- Summary Footer ---
        const annualWealthGain = (effectiveMonthlyB - effectiveMonthlyA) * 12;
        
        wealthGainAmount.textContent = formatCurrency(annualWealthGain);
        summaryMessage.innerHTML = `By using the Employer NPS route, your total annual wealth (Salary + Retirement Savings) increases by <strong>${formatCurrency(annualWealthGain)}</strong> due to tax optimization.`;
        
        const footer = document.querySelector('.summary-footer');
        if (annualWealthGain > 0) {
            footer.classList.add('success-box');
        } else {
            footer.classList.remove('success-box');
        }
    }

    // Initial calculation
    calculate();
});
