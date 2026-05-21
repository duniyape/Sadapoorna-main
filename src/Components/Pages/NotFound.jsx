// src/pages/NotFound.jsx
import React from 'react';

const NotFound = () => {
  return (
    <div style={styles.container}>
      <h3 style={styles.title}>404 - Page Not Found</h3>
      <p style={styles.message}>The page you are looking for doesn't exist or has been moved.</p>
      {/* <a href="/" style={styles.link}>Go to Home</a> */}
    </div>
  );
};

const styles = {
  container: {
    textAlign: 'center',
    marginTop: '100px',
  },
  title: {
    fontSize: '2rem',
    color: '#e74c3c',
  },
  message: {
    marginTop: 10,
    fontSize: '1.2rem',
    color: '#555',
  },
  link: {
    display: 'inline-block',
    marginTop: 20,
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: '#fff',
    textDecoration: 'none',
    borderRadius: 5,
  },
};

export default NotFound;
