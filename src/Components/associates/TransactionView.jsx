export const TransactionView = ({ data }) => {
  return (
    <div style={{ backgroundColor: '#F5F1E7', margin: '10px   0px', padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ marginRight: '10px', backgroundColor: 'white', borderRadius: '20px', padding: '8px' }}>
          <span style={{ color: data.dr_amt !== 0 ? 'green' : 'red' }}>{data.dr_amt !== 0 ? '↓' : '↑'}</span>
        </div>
        <div>
          <div style={{ fontSize: '14px', color: 'black' }}>{data.particular}</div>
          <div style={{ fontSize: '10px', color: 'black' }}>{moment(data.date).format('MMM Do YY')}</div>
        </div>
      </div>
      <div style={{ color: data.dr_amt !== 0 ? 'green' : 'red' }}>{data.dr_amt !== 0 ? '+' + data.dr_amt : '-' + data.cr_amt}</div>
    </div>
  );
};