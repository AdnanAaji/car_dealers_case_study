# Car Dealer Leads Dashboard - Setup Guide

A complete AI-powered lead scoring system for car dealers that processes call transcripts, extracts sales signals using LLM, and displays prioritized leads in an interactive dashboard.

---

## 📋 **Table of Contents**

1. [Prerequisites](#prerequisites)
2. [Project Overview](#project-overview)
3. [Step-by-Step Setup](#step-by-step-setup)
4. [Configuration](#configuration)
5. [Usage](#usage)
6. [Troubleshooting](#troubleshooting)

---

## ✅ **Prerequisites**

Before starting, ensure you have:

- **n8n** installed and running (local or cloud)
  - Download from: https://n8n.io/
  - Default URL: `http://localhost:5678`
- **Node.js** (v16 or higher)
- **npm** or **yarn** package manager
- **Groq API Key** (for LLM processing)
  - Sign up at: https://console.groq.com/
- **Excel file** with call transcript data (sample format provided)

---

## 🏗️ **Project Overview**

This project consists of:

1. **n8n Workflows** (Backend)
   - `workflow.json` - Data processing workflow
   - `dashboard-workflow.json` - Dashboard API workflow

2. **React Frontend** (Dashboard UI)
   - Located in `/frontend` directory
   - Vite + React application

3. **Data Flow**
   ```
   Excel Upload → Extract Data → LLM Analysis → Score Leads → Store in DB → Dashboard Display
   ```

---

## 🚀 **Step-by-Step Setup**

### **STEP 1: Start n8n**

1. **Install n8n** (if not already installed):
   ```bash
   npm install n8n -g
   ```

2. **Start n8n**:
   ```bash
   n8n start
   ```

3. **Access n8n**:
   - Open browser: `http://localhost:5678`
   - Create account or login

---

### **STEP 2: Create Data Table**

1. **Navigate to Data Tables**:
   - In n8n, click **"Data"** in the left sidebar
   - Click **"Data Tables"**
   - Click **"Create Table"**

2. **Configure Table**:
   - **Name**: `Scored Data1` (or any name you prefer)
   - **Description**: `Stores processed car dealer leads with scores and insights`

3. **Add Columns**:
   Click **"Add Column"** for each field:

   | Column Name | Type | Required |
   |------------|------|----------|
   | `Score` | Number | No |
   | `Call_ID` | String | No |
   | `Name` | String | No |
   | `Last_Name` | String | No |
   | `Make` | String | No |
   | `Model` | String | No |
   | `Year` | String | No |
   | `Price_Estimation` | String | No |
   | `Status` | String | No |
   | `Transcript` | String | No |
   | `Call_Successful` | String | No |
   | `LLM_Insights` | String | No |

4. **Save Table**:
   - Click **"Create"**
   - **Copy the Table ID** (you'll need this later)
   - It looks like: `MP8BpSOjtw75U1sc`

---

### **STEP 3: Configure Groq API Credentials**

1. **Get Groq API Key**:
   - Go to: https://console.groq.com/
   - Sign up or login
   - Navigate to **API Keys**
   - Click **"Create API Key"**
   - Copy your API key

2. **Add Credentials in n8n**:
   - In n8n, go to **Settings** → **Credentials**
   - Click **"Add Credential"**
   - Search for **"Groq API"**
   - Enter your API key
   - Name it: `Groq account` (or any name)
   - Click **"Save"**
   - **Note the Credential ID** (you'll need this)

---

### **STEP 4: Import Workflow 1 (Data Processing)**

1. **Import Workflow**:
   - In n8n, click **"Workflows"** → **"Add Workflow"**
   - Click the **three dots** (⋮) → **"Import from File"**
   - Select `workflow.json` from this project
   - Click **"Import"**

2. **Update Data Table ID**:
   - Find the **"Insert row1"** node (for successful calls)
   - Click on it
   - In **"Data Table"** field, select your table: `Scored Data1`
   - Repeat for **"Insert row"** node (for failed calls)

3. **Update Groq Credentials**:
   - Find the **"Groq Chat Model"** node
   - Click on it
   - In **"Credential"** dropdown, select your Groq credential
   - If needed, update the credential ID in the node settings

4. **Update Form Trigger** (Optional):
   - Find the **"On form submission"** node
   - Click on it
   - Note the **Webhook URL** (you'll see it in the node)
   - Or leave as default

5. **Activate Workflow**:
   - Click the **toggle switch** at the top right
   - Workflow should turn **green** (active)

---

### **STEP 5: Import Workflow 2 (Dashboard API)**

1. **Import Workflow**:
   - Click **"Workflows"** → **"Add Workflow"**
   - Click **three dots** (⋮) → **"Import from File"**
   - Select `dashboard-workflow.json` from this project
   - Click **"Import"**

2. **Update Data Table ID**:
   - Find the **"Read from Data Table"** node
   - Click on it
   - In **"Data Table"** field, select your table: `Scored Data1`
   - Make sure it matches the table from Step 2

3. **Note Webhook URL**:
   - Find the **"Webhook Trigger"** node
   - Click on it
   - Copy the **Production URL**: `http://localhost:5678/webhook/dashboard-data`
   - You'll need this for the frontend

4. **Activate Workflow**:
   - Click the **toggle switch** at the top right
   - Workflow should turn **green** (active)

---

### **STEP 6: Setup Frontend**

1. **Navigate to Frontend Directory**:
   ```bash
   cd frontend
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Update Webhook URL** (if needed):
   - Open `src/App.jsx`
   - Find line ~11: `const webhookUrl = 'http://localhost:5678/webhook/dashboard-data';`
   - Update if your n8n URL is different

4. **Update Form Webhook ID** (if needed):
   - In `src/App.jsx`, find line ~95: `const formWebhookId = 'af5995a2-55c6-40ae-bd4a-2af77c15be89';`
   - Replace with your actual form webhook ID from Workflow 1

5. **Start Development Server**:
   ```bash
   npm run dev
   ```

6. **Access Dashboard**:
   - Open browser: `http://localhost:5173`
   - You should see the dashboard (may be empty until you upload data)

---

### **STEP 7: Prepare Excel File**

Your Excel file should have the following columns:

| Column Name | Description | Example |
|------------|-------------|---------|
| `Name` | Seller first name | John |
| `Last Name` | Seller last name | Doe |
| `Make` | Car make | Tesla |
| `Modell` | Car model | Model Y |
| `Year` | Car year | 2024 |
| `Price estimation` | Estimated price | 35000 |
| `Status` | Lead status | called |
| `Transcript` | Call transcript text | "User: Hello..." |
| `Call successful` | true/false | true |
| `ID` | Unique call ID | call_001 |

**Sample Excel Format**:
```
Name | Last Name | Make | Modell | Year | Price estimation | Status | Transcript | Call successful | ID
John | Doe       | Tesla| Model Y| 2024 | 35000           | called | "..."      | true           | 001
```

---

### **STEP 8: Upload Data and Test**

1. **Upload Excel File**:
   - In the dashboard, click **"📤 Upload Excel File"**
   - Select your Excel file
   - Wait for upload confirmation

2. **Monitor Processing**:
   - Go to n8n → **"Executions"** tab
   - Watch Workflow 1 execute
   - Check for any errors

3. **Verify Data Storage**:
   - In n8n → **"Data"** → **"Data Tables"**
   - Open your table: `Scored Data1`
   - Verify rows were added

4. **Check Dashboard**:
   - Refresh the dashboard browser tab
   - You should see leads appear in the table
   - Check stats are showing correctly

---

## ⚙️ **Configuration**

### **Update Data Table ID in Workflows**

If you created a table with a different ID, update these files:

**In `workflow.json`**:
- Search for: `MP8BpSOjtw75U1sc`
- Replace with your table ID (2 places)

**In `dashboard-workflow.json`**:
- Search for: `MP8BpSOjtw75U1sc`
- Replace with your table ID (1 place)

### **Update Form Webhook ID**

**In `frontend/src/App.jsx`**:
- Find: `const formWebhookId = 'af5995a2-55c6-40ae-bd4a-2af77c15be89';`
- Replace with your form webhook ID from Workflow 1

### **Update n8n URL**

If n8n is running on a different URL:

**In `frontend/src/App.jsx`**:
- Update: `const webhookUrl = 'http://localhost:5678/webhook/dashboard-data';`
- Update: `const uploadUrl = 'http://localhost:5678/form/${formWebhookId}';`

---

## 📖 **Usage**

### **Uploading New Data**

1. **Via Dashboard**:
   - Click **"📤 Upload Excel File"** button
   - Select your Excel file
   - Wait for processing
   - Dashboard refreshes automatically

2. **Via n8n Form**:
   - Use the form trigger URL from Workflow 1
   - Upload file through the form
   - Processing happens automatically

### **Viewing Leads**

- **Filter by Priority**: Click filter buttons (All, Hot, Medium, Low)
- **Sort by Score**: Click "Score" column header
- **View Details**: Click "View" or "Contact Now" buttons

### **Understanding Scores**

- **80-100**: Hot leads - High priority, contact immediately
- **60-80**: Medium leads - Good potential, follow up soon
- **Below 60**: Low leads - Lower priority or needs more info

---

## 🔧 **Troubleshooting**

### **Dashboard Shows "Loading..." Forever**

**Possible Causes**:
- Dashboard workflow not activated
- Wrong webhook URL
- Data table is empty

**Solutions**:
1. Check Workflow 2 is active (green toggle)
2. Verify webhook URL in `App.jsx` matches n8n
3. Test webhook directly: `http://localhost:5678/webhook/dashboard-data`
4. Check browser console for errors

### **Upload Fails**

**Possible Causes**:
- Form webhook ID incorrect
- File format not supported
- n8n not running

**Solutions**:
1. Verify form webhook ID in `App.jsx`
2. Check file is `.xlsx`, `.xls`, or `.csv`
3. Ensure n8n is running
4. Check n8n executions for errors

### **No Data After Upload**

**Possible Causes**:
- Workflow 1 not activated
- Groq API credentials missing
- Excel format incorrect

**Solutions**:
1. Check Workflow 1 is active
2. Verify Groq credentials are configured
3. Check Excel file format matches requirements
4. Review n8n execution logs for errors

### **LLM Insights Show "unclear"**

**Possible Causes**:
- Transcript doesn't contain relevant information
- LLM API error
- Old data (before LLM insights were stored)

**Solutions**:
1. Check transcript has actual conversation content
2. Verify Groq API key is valid
3. Re-upload data to get fresh LLM analysis
4. Check n8n execution for LLM errors

### **Scores Always 0**

**Possible Causes**:
- "Call successful" field is "false"
- LLM analysis failed
- Scoring code has errors

**Solutions**:
1. Check Excel has "Call successful" = "true" for test data
2. Verify LLM node executes successfully
3. Check scoring code node for errors
4. Review execution logs

---

## 📊 **Project Structure**

```
car_dealers_study_case/
├── workflow.json              # Main data processing workflow
├── dashboard-workflow.json    # Dashboard API workflow
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Main React component
│   │   ├── App.css           # Styles
│   │   └── main.jsx          # Entry point
│   ├── package.json
│   └── vite.config.js
├── README.md                  # This file
├── ARCHITECTURE.md            # System architecture docs
├── DASHBOARD_FEATURES.md      # Dashboard features guide
└── LOOM_VIDEO_SCRIPT.md       # Video recording script
```

---

## 🔗 **Useful Links**

- **n8n Documentation**: https://docs.n8n.io/
- **Groq API**: https://console.groq.com/
- **React Documentation**: https://react.dev/
- **Vite Documentation**: https://vitejs.dev/

---

## 📝 **Next Steps**

After setup is complete:

1. **Test with Sample Data**: Upload a small Excel file to verify everything works
2. **Review Dashboard**: Check all features are working
3. **Customize Scoring**: Adjust weights in `workflow.json` if needed
4. **Add More Fields**: Extend data table and workflows as needed
5. **Deploy**: Consider deploying n8n and frontend for production use

---

## 🆘 **Getting Help**

If you encounter issues:

1. **Check Logs**: Review n8n execution logs
2. **Browser Console**: Check for frontend errors
3. **Verify Configuration**: Ensure all IDs and URLs are correct
4. **Review Documentation**: Check `ARCHITECTURE.md` for system details

---

## ✅ **Setup Checklist**

Use this checklist to ensure everything is configured:

- [ ] n8n installed and running
- [ ] Data table created with all columns
- [ ] Table ID copied and noted
- [ ] Groq API key obtained
- [ ] Groq credentials added to n8n
- [ ] Workflow 1 imported and configured
- [ ] Workflow 1 activated
- [ ] Workflow 2 imported and configured
- [ ] Workflow 2 activated
- [ ] Frontend dependencies installed
- [ ] Webhook URLs updated in frontend
- [ ] Form webhook ID updated in frontend
- [ ] Frontend running (`npm run dev`)
- [ ] Dashboard accessible in browser
- [ ] Excel file prepared with correct format
- [ ] Test upload successful
- [ ] Data appears in dashboard

---

## 🎉 **You're All Set!**

Once all steps are complete, your Car Dealer Leads Dashboard should be fully functional. Upload your Excel files and start prioritizing leads!

---

**Last Updated**: December 23, 2025  
**Version**: 1.0

