import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  const fetchLeads = () => {
    setLoading(true);
    setError(null); // Clear any previous errors
    // Replace with your n8n webhook URL if different
    const webhookUrl = 'http://localhost:5678/webhook/dashboard-data';

    fetch(webhookUrl)
      .then(async response => {
        if (!response.ok) {
          throw new Error(`Network response was not ok: ${response.status} ${response.statusText}`);
        }
        
        // Check if response has content before parsing JSON
        const contentType = response.headers.get('content-type');
        const text = await response.text();
        
        // If response is empty, return empty array
        if (!text || text.trim() === '') {
          console.log("Empty response received from API");
          setLeads([]);
          setLoading(false);
          return;
        }
        
        // Try to parse JSON
        let data;
        try {
          data = JSON.parse(text);
        } catch (parseError) {
          console.error("Failed to parse JSON response:", parseError);
          console.error("Response text:", text);
          throw new Error('Invalid JSON response from server');
        }
        
        console.log("Data received from n8n:", JSON.stringify(data, null, 2));

        // Check if data is empty or null
        if (!data || (Array.isArray(data) && data.length === 0)) {
          console.log("No data received from API");
          setLeads([]);
          setLoading(false);
          return;
        }

        const items = Array.isArray(data) ? data : (data ? [data] : []); // Ensure data is not null/undefined

        const extractedData = items
          .map(item => {
            if (!item) {
              return null;
            }
            
            // Handle both formats: {json: {...}} or direct {...}
            const leadData = item.json || item;
            
            if (!leadData) {
              return null;
            }
            
            // Skip empty records
            if (!leadData.Name && !leadData.ID && !leadData['Call ID']) {
              return null;
            }
            
            // Parse insights, handling errors gracefully
            let insights = {};
            try {
              const textData = leadData.text || leadData.LLM_Insights || '';
              insights = textData ? JSON.parse(textData) : {};
            } catch (e) {
              console.error("Failed to parse insights for item:", leadData.ID || leadData['Call ID'], e);
              insights = {
                asking_price: null,
                negotiation_willingness: 'unclear',
                handover_timing: 'unclear',
                car_condition: 'unclear',
                owners_count: null,
                seller_sentiment: 'unclear'
              };
            }
            
            return {...leadData, insights};
          })
          .filter(Boolean); // Remove any nulls created by skipping invalid items

        console.log("Processed leads:", extractedData.length);
        setLeads(extractedData);
        setLoading(false);
      })
      .catch(error => {
        console.error("Error fetching leads:", error);
        setError(error);
        setLeads([]); // Set empty array on error to show empty state
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check if file is Excel format
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      setUploadStatus({ type: 'error', message: 'Please upload an Excel file (.xlsx, .xls, or .csv)' });
      return;
    }

    setUploading(true);
    setUploadStatus({ type: 'info', message: 'Uploading file...' });

    // n8n form trigger URL - update this with your actual form webhook ID
    const formWebhookId = 'af5995a2-55c6-40ae-bd4a-2af77c15be89';
    const uploadUrl = `http://localhost:5678/form/${formWebhookId}`;

    const formData = new FormData();
    formData.append('File', file);

    try {
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      setUploadStatus({ type: 'success', message: 'File uploaded successfully! Processing data...' });
      
      // Wait a bit for processing, then refresh data
      setTimeout(() => {
        setUploadStatus({ type: 'info', message: 'Refreshing dashboard...' });
        fetchLeads();
        setTimeout(() => {
          setUploadStatus({ type: 'success', message: 'Dashboard updated!' });
          setTimeout(() => setUploadStatus(null), 3000);
        }, 2000);
      }, 3000);

    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus({ type: 'error', message: `Upload failed: ${error.message}` });
    } finally {
      setUploading(false);
      // Reset file input
      event.target.value = '';
    }
  };

  return (
    <div className="App">
      <div className="header-section">
        <h1>Car Dealer Leads Dashboard</h1>
        <FileUploadButton 
          onFileSelect={handleFileUpload} 
          uploading={uploading}
          uploadStatus={uploadStatus}
        />
      </div>
      {loading && (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading leads data...</p>
        </div>
      )}
      {error && (
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h2>Unable to Load Data</h2>
          <p>{error.message}</p>
          <p className="error-hint">Please check if the n8n workflow is running and try again.</p>
          <button 
            className="retry-button" 
            onClick={() => {
              setError(null);
              fetchLeads();
            }}
          >
            🔄 Retry
          </button>
        </div>
      )}
      {uploadStatus && (
        <div className={`upload-status upload-status-${uploadStatus.type}`}>
          {uploadStatus.type === 'info' && '⏳ '}
          {uploadStatus.type === 'success' && '✅ '}
          {uploadStatus.type === 'error' && '❌ '}
          {uploadStatus.message}
        </div>
      )}
      {!loading && !error && (
        <>
          <DashboardStats leads={leads} />
          <LeadsTable leads={leads} onRefresh={fetchLeads} />
        </>
      )}
    </div>
  );
}

const FileUploadButton = ({ onFileSelect, uploading, uploadStatus }) => {
  const fileInputRef = React.useRef(null);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="upload-section">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={onFileSelect}
        style={{ display: 'none' }}
        disabled={uploading}
      />
      <button
        className={`upload-button ${uploading ? 'uploading' : ''}`}
        onClick={handleClick}
        disabled={uploading}
      >
        {uploading ? (
          <>
            <span className="spinner"></span>
            Uploading...
          </>
        ) : (
          <>
            📤 Upload Excel File
          </>
        )}
      </button>
    </div>
  );
};

const DashboardStats = ({ leads }) => {
  const hotLeads = leads.filter(lead => lead.score > 80).length;
  const mediumLeads = leads.filter(lead => lead.score > 60 && lead.score <= 80).length;
  const urgentLeads = leads.filter(lead => {
    const timing = lead.urgency ;
    return timing === 'immediate' || timing === '1-2 weeks';
  }).length;
  const avgScore = leads.length > 0 
    ? Math.round(leads.reduce((sum, lead) => sum + (lead.score || 0), 0) / leads.length)
    : 0;

  return (
    <div className="stats-container">
      <div className="stat-card">
        <h2>Total Leads</h2>
        <p>{leads.length}</p>
      </div>
      <div className="stat-card stat-card-hot">
        <h2>Hot Leads (&gt;80)</h2>
        <p>{hotLeads}</p>
      </div>
      <div className="stat-card stat-card-urgent">
        <h2>Urgent Leads</h2>
        <p>{urgentLeads}</p>
      </div>
      <div className="stat-card">
        <h2>Avg Score</h2>
        <p>{avgScore}</p>
      </div>
    </div>
  );
};

const LeadsTable = ({ leads, onRefresh }) => {
  const [sortConfig, setSortConfig] = useState({ key: 'score', direction: 'descending' });
  const [filterScore, setFilterScore] = useState('all'); // 'all', 'hot', 'medium', 'low'

  const filteredLeads = React.useMemo(() => {
    let filtered = [...leads];
    
    // Apply score filter
    if (filterScore === 'hot') {
      filtered = filtered.filter(lead => lead.score > 80);
    } else if (filterScore === 'medium') {
      filtered = filtered.filter(lead => lead.score > 60 && lead.score <= 80);
    } else if (filterScore === 'low') {
      filtered = filtered.filter(lead => lead.score <= 60);
    }
    
    return filtered;
  }, [leads, filterScore]);

  const sortedLeads = React.useMemo(() => {
    let sortableItems = [...filteredLeads];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredLeads, sortConfig]);

  const requestSort = (key) => {
    let direction = 'ascending';
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === 'ascending'
    ) {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getPriorityClass = (score) => {
    if (score > 80) return 'priority-high';
    if (score > 60) return 'priority-medium';
    return 'priority-low';
  };

  const getUrgencyLabel = (timing) => {
    if (!timing || timing === 'unclear') return 'Unclear';
    const labels = {
      'immediate': '🚨 Immediate',
      '1-2 weeks': '⚡ 1-2 Weeks',
      '2-4 weeks': '📅 2-4 Weeks',
      'flexible': '🔄 Flexible'
    };
    return labels[timing] || timing;
  };

  const getUrgencyClass = (timing) => {
    if (timing === 'immediate') return 'urgency-immediate';
    if (timing === '1-2 weeks') return 'urgency-high';
    if (timing === '2-4 weeks') return 'urgency-medium';
    return 'urgency-low';
  };

  return (
    <div className="leads-section">
      <div className="filter-controls">
        <h3>Filter by Priority:</h3>
        <div className="filter-buttons">
          <button 
            className={`filter-btn ${filterScore === 'all' ? 'active' : ''}`}
            onClick={() => setFilterScore('all')}
          >
            All ({leads.length})
          </button>
          <button 
            className={`filter-btn filter-hot ${filterScore === 'hot' ? 'active' : ''}`}
            onClick={() => setFilterScore('hot')}
          >
            Hot ({leads.filter(l => l.score > 80).length})
          </button>
          <button 
            className={`filter-btn filter-medium ${filterScore === 'medium' ? 'active' : ''}`}
            onClick={() => setFilterScore('medium')}
          >
            Medium ({leads.filter(l => l.score > 60 && l.score <= 80).length})
          </button>
          <button 
            className={`filter-btn filter-low ${filterScore === 'low' ? 'active' : ''}`}
            onClick={() => setFilterScore('low')}
          >
            Low ({leads.filter(l => l.score <= 60).length})
          </button>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Photo</th>
            <th>Car Details</th>
            <th>Year</th>
            <th>Mileage</th>
            <th>Price</th>
            <th>Condition</th>
            <th>Urgency</th>
            <th onClick={() => requestSort('score')} className="sortable">
              Score {sortConfig.key === 'score' ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : ''}
            </th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {sortedLeads.length === 0 ? (
            <tr>
              <td colSpan="9" style={{textAlign: 'center', padding: '2rem'}}>
                {leads.length === 0 ? (
                  <div>
                    <div style={{fontSize: '2em', marginBottom: '0.5rem'}}>📊</div>
                    <div style={{fontSize: '1.1em', fontWeight: 'bold', marginBottom: '0.5rem'}}>No Leads Available</div>
                    <div style={{color: '#aaa', fontSize: '0.9em'}}>Upload an Excel file to start processing car dealer leads.</div>
                  </div>
                ) : (
                  'No leads found matching the current filter.'
                )}
              </td>
            </tr>
          ) : (
            sortedLeads.map((lead, index) => {
              const isHotLead = lead.score > 80;
              return (
                <tr key={index} className={isHotLead ? 'hot-lead-row' : ''}>
                  <td>
                    <div className="car-photo">
                      {lead.Photo || lead.photo ? (
                        <img src={lead.Photo || lead.photo} alt={`${lead.Make} ${lead.Modell}`} />
                      ) : (
                        <div className="photo-placeholder">
                          <span>🚗</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="car-details">
                      <strong>{lead.Make || 'N/A'} {lead.Modell || 'N/A'}</strong>
                      <small>{lead.Name} {lead['Last Name']}</small>
                    </div>
                  </td>
                  <td>{lead.Year || 'N/A'}</td>
                  <td>
                    {lead.Mileage || lead.mileage 
                      ? `${lead.Mileage || lead.mileage} km`
                      : 'N/A'}
                  </td>
                  <td>
                    {lead.insights?.asking_price 
                      ? `€${lead.insights.asking_price.toLocaleString()}` 
                      : lead['Price estimation'] 
                        ? `€${parseInt(lead['Price estimation']).toLocaleString()}` 
                        : 'N/A'}
                  </td>
                  <td>
                    <span className="condition-badge">
                      {(lead.car_condition || lead.insights?.car_condition) && 
                       (lead.car_condition || lead.insights?.car_condition) !== 'unclear'
                        ? (lead.car_condition || lead.insights?.car_condition).charAt(0).toUpperCase() + 
                          (lead.car_condition || lead.insights?.car_condition).slice(1)
                        : 'Unclear'}
                    </span>
                  </td>
                  <td>
                    <span className={`urgency-badge ${getUrgencyClass(lead.urgency || lead.insights?.handover_timing)}`}>
                      {getUrgencyLabel(lead.urgency || lead.insights?.handover_timing)}
                    </span>
                  </td>
                  <td>
                    <div className="score-cell">
                      <span className={`priority-indicator ${getPriorityClass(lead.score || 0)}`}></span>
                      <strong>{lead.score || 0}</strong>
                    </div>
                  </td>
                  <td>
                    {isHotLead ? (
                      <button 
                        className="cta-button cta-button-hot"
                        onClick={() => alert(`Contact ${lead.Name} ${lead['Last Name']} - Hot Lead!`)}
                      >
                        🚀 Contact Now
                      </button>
                    ) : (
                      <button 
                        className="cta-button"
                        onClick={() => alert(`View details for ${lead.Name}`)}
                      >
                        View
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default App;