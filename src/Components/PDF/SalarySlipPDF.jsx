import React from "react";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"; // FIXED TYPO HERE
import { toWords } from "number-to-words";
// Import your logo from the 'src/assets' folder
import myLogo from '../../assets/logo.png'; // Make sure this path is correct

// --- Styles for the PDF Document ---
const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontSize: 10,
    fontFamily: 'Helvetica',
  },
  pageOutline: {
    border: '1px solid #000',
    padding: 10,
  },
  // --- HEADER STYLES ---
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    border: '1px solid #000',
    marginBottom: 15,
    height: 60,
  },
  headerLeft: {
    width: '25%',
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#000',
  },
  logo: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
  },
  headerCenter: {
    flex: 1,
    textAlign: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#000',
  },
  salarySlipText: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
  },
  horizontalLine: {
    borderBottomColor: '#999',
    borderBottomWidth: 1,
    width: '60%',
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 2,
  },
  periodText: {
    fontSize: 12,
    color: '#555',
  },
  headerRight: {
    width: '30%',
    backgroundColor: 'rgb(242, 123, 123)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  dotPatternBackground: {
    position: 'absolute',
    top: 0, left: -10, right: -10, bottom: 0,
    textAlign: 'center',
    fontSize: 8,
    lineHeight: 1.1,
    color: 'rgba(255, 255, 255, 0.25)',
  },
  confidentialText: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: 'white',
    textAlign: 'center',
    zIndex: 1,
  },
  // --- EMPLOYEE DETAILS STYLES ---
  employeeDetailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    padding: 8,
    border: '1px solid #000',
    borderRadius: 5,
  },
  detailColumn: {
    width: '48%',
  },
  detailColumnLeft: {
    width: '48%',
    borderRightWidth: 1,
    borderRightColor: '#ccc',
    paddingRight: 10,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  detailLabel: {
    width: '100px',
    fontFamily: 'Helvetica-Bold',
  },
  detailValue: {},
  
  // --- NEW EARNINGS/DEDUCTIONS TABLE STYLES ---
  newTable: {
    border: '1px solid #000',
  },
  newTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#ffdddd',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    padding: 5,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
  },
  newTableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 4,
    paddingHorizontal: 5,
    fontSize: 9,
  },
  newTableFooter: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderTopWidth: 1,
    borderTopColor: '#000',
    padding: 6,
    fontFamily: 'Helvetica-Bold',
  },
  verticalLine: {
    width: 1,
    backgroundColor: '#000',
  },
  earningsColumn: {
    width: '50%',
    paddingRight: 5,
  },
  deductionsColumn: {
    width: '50%',
    paddingLeft: 5,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemLabel: {
    textAlign: 'left',
  },
  itemAmount: {
    textAlign: 'right',
  },
  
  // --- FOOTER STYLES ---
  footerContainer: {
    flexDirection: 'row',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#000',
    paddingTop: 10,
  },
  bankDetails: {
    width: '50%',
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: '#000',
  },
  netPaySection: {
    width: '50%',
    paddingLeft: 10,
  },
  netPayHeader: {
    backgroundColor: '#ffdddd',
    padding: 6,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center',
  },
  netPayValue: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    padding: '8px 8px 0 8px',
    textAlign: 'right',
  },
  netPayDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    marginVertical: 5,
    marginHorizontal: 8,
  },
  netPayWords: {
    fontSize: 9,
    fontStyle: 'italic',
    color: '#444',
    padding: '0 8px 8px 8px',
    textTransform: 'capitalize',
    textAlign: 'right',
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
  },
  // --- STYLE FOR THE GENERATED SLIP TEXT ---
  generatedSlipText: {
    position: 'absolute',
    bottom: 10,
    right: 20,
    fontSize: 8,
    color: 'rgba(181, 170, 170, 0.93)',
    fontFamily: 'Helvetica-Oblique',
  }
});

const SalarySlipPDF = ({ employee, salary, calculations, period }) => {
  if (!employee || !salary || !calculations || !period) {
    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <Text style={styles.errorText}>
            Error: Required data is missing. Could not generate PDF.
          </Text>
        </Page>
      </Document>
    );
  }

  const allEarnings = Object.entries(salary.earnings || {});
  const allDeductions = Object.entries(salary.deductions || {});
  const netPayInWords = toWords(calculations.netSalary || 0);

  const singleLineOfDots = '. '.repeat(50);
  const dots = Array(30).fill(singleLineOfDots).join('\n');
  
  const maxRows = Math.max(allEarnings.length, allDeductions.length);
  const tableRows = Array.from({ length: maxRows }, (_, i) => i);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.pageOutline}> 
          {/* Header and Employee Details */}
          <View style={styles.headerContainer}>
            <View style={styles.headerLeft}>
              <Image style={styles.logo} src={myLogo} />
            </View>
            <View style={styles.headerCenter}>
              <Text style={styles.salarySlipText}>SALARY SLIP</Text>
              <View style={styles.horizontalLine} /> 
              <Text style={styles.periodText}>{period.month} {period.year}</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.dotPatternBackground}>{dots}</Text>
              <Text style={styles.confidentialText}>CONFIDENTIAL</Text>
            </View>
          </View>
          <View style={styles.employeeDetailsContainer}>
            <View style={styles.detailColumnLeft}> 
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Name</Text>
                <Text style={styles.detailValue}>: {employee.name || 'N/A'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Employee ID</Text>
                <Text style={styles.detailValue}>: {employee.id || "-"}</Text>
              </View>
            </View>
            <View style={styles.detailColumn}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Designation</Text>
                <Text style={styles.detailValue}>: {employee.designation || 'N/A'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Department</Text>
                <Text style={styles.detailValue}>: {employee.department || 'N/A'}</Text>
              </View>
            </View>
          </View>

          {/* New Earnings & Deductions Table */}
          <View style={styles.newTable}>
            {/* Header */}
            <View style={styles.newTableHeader}>
              <View style={styles.earningsColumn}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemLabel}>Description</Text>
                  <Text style={styles.itemAmount}>Earnings</Text>
                </View>
              </View>
              <View style={styles.verticalLine}></View>
              <View style={styles.deductionsColumn}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemLabel}>Description</Text>
                  <Text style={styles.itemAmount}>Deductions</Text>
                </View>
              </View>
            </View>
            {/* Body */}
            {tableRows.map(index => {
              const earning = allEarnings[index];
              const deduction = allDeductions[index];
              return (
                <View style={styles.newTableRow} key={`row-${index}`}>
                  <View style={styles.earningsColumn}>
                    {earning && (
                      <View style={styles.itemRow}>
                        <Text style={styles.itemLabel}>{earning[0].replace(/_/g, ' ').toUpperCase()}</Text>
                        <Text style={styles.itemAmount}>{earning[1].toFixed(2)}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.verticalLine}></View>
                  <View style={styles.deductionsColumn}>
                    {deduction && (
                      <View style={styles.itemRow}>
                        <Text style={styles.itemLabel}>{deduction[0].replace(/_/g, ' ').toUpperCase()}</Text>
                        <Text style={styles.itemAmount}>{deduction[1].toFixed(2)}</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
            {/* Footer */}
            <View style={styles.newTableFooter}>
                <View style={styles.earningsColumn}>
                    <View style={styles.itemRow}>
                        <Text style={styles.itemLabel}>TOTAL EARNINGS</Text>
                        <Text style={styles.itemAmount}>{(calculations.grossSalary || 0).toFixed(2)}</Text>
                    </View>
                </View>
                <View style={styles.verticalLine}></View>
                <View style={styles.deductionsColumn}>
                    <View style={styles.itemRow}>
                        <Text style={styles.itemLabel}>TOTAL DEDUCTIONS</Text>
                        <Text style={styles.itemAmount}>{(calculations.totalDeductions || 0).toFixed(2)}</Text>
                    </View>
                </View>
            </View>
          </View>

          {/* --- FOOTER & NET PAY --- */}
          <View style={styles.footerContainer}>
            {/* Left side with bank data */}
            <View style={styles.bankDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Payment Date</Text>
                <Text style={styles.detailValue}>: {new Date().toLocaleDateString("en-GB")}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Bank Name</Text>
                <Text style={styles.detailValue}>: {employee.bankName}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Account #</Text>
                <Text style={styles.detailValue}>: {employee.bankAccount}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>IFSC Code</Text>
                <Text style={styles.detailValue}>: {employee.ifsc || 'N/A'}</Text>
              </View>
            </View>

            {/* Right side with Net Pay */}
            <View style={styles.netPaySection}>
              <Text style={styles.netPayHeader}>NET PAY</Text>
              <Text style={styles.netPayValue}>{(calculations.netSalary || 0).toFixed(2)}</Text>
              <View style={styles.netPayDivider} />
              <Text style={styles.netPayWords}>{netPayInWords}</Text>
            </View>
          </View>
        </View> 

        {/* Computer generated slip text */}
        <Text style={styles.generatedSlipText}>
          Its  computer genrrated slip
        </Text>
      </Page>
    </Document>
  );
};

export default SalarySlipPDF;