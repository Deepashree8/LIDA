const express = require("express");
const mongoose = require("mongoose");
const fs = require("fs");
const { createObjectCsvWriter } = require("csv-writer");

const app = express();

mongoose.connect('mongodb://localhost:27017/ABC_SCHOOL')
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('Error connecting to MongoDB', err));

app.get("/generate_csv", async (req, res) => {
    const { className } = req.query; // Get class name from query parameter
    if (!className) {
        return res.status(400).send("Class name not provided");
    }

    try {
        // Step 1: Fetch data from MongoDB collection
        const collection = mongoose.connection.collection(className);
        const classData = await collection.find({}).toArray();

        if (classData.length === 0) {
            return res.status(404).send("No data found for this class");
        }

        console.log("Fetched Data from MongoDB:", classData); // Debugging log

        // ✅ Step 2: Flatten the nested JSON structure
        const flattenedData = classData.flatMap(student => {
            if (!student.attendance_data) return [];

            return Object.entries(student.attendance_data).map(([date, attendance]) => ({
                RollNo: student.rollno || "N/A",
                Name: student.name || "N/A",
                Date: new Date(date).toISOString().split('T')[0],
                Attendance_Summary: attendance?.attendance_summary || "N/A",
                Present_Count: attendance?.attendance_count?.present || 0,
                Absent_Count: attendance?.attendance_count?.absent || 0,
                Mathematics: attendance?.attendance?.Mathematics || "N/A",
                Physics: attendance?.attendance?.Physics || "N/A",
                Chemistry: attendance?.attendance?.Chemistry || "N/A",
                Biology: attendance?.attendance?.Biology || "N/A",
                English: attendance?.attendance?.English || "N/A",
                Total_Present_Days: student?.overall_attendance?.present_days || 0,
                Total_Absent_Days: student?.overall_attendance?.absent_days || 0,
                Attendance_Percentage: student?.overall_attendance?.attendance_percentage || 0
            }));
        });

        console.log("Flattened Data:", flattenedData); // Debugging log

        if (flattenedData.length === 0) {
            return res.status(404).send("No attendance records found for this class");
        }

        // Step 3: Define CSV file path & Headers
        const filepath = `./${className}_data.csv`;
        const csvWriter = createObjectCsvWriter({
            path: filepath,
            header: [
                { id: "RollNo", title: "Roll No" },
                { id: "Name", title: "Name" },
                { id: "Date", title: "Date" },
                { id: "Attendance_Summary", title: "Attendance Summary" },
                { id: "Present_Count", title: "Present Count" },
                { id: "Absent_Count", title: "Absent Count" },
                { id: "Mathematics", title: "Mathematics" },
                { id: "Physics", title: "Physics" },
                { id: "Chemistry", title: "Chemistry" },
                { id: "Biology", title: "Biology" },
                { id: "English", title: "English" },
                { id: "Total_Present_Days", title: "Total Present Days" },
                { id: "Total_Absent_Days", title: "Total Absent Days" },
                { id: "Attendance_Percentage", title: "Attendance Percentage" }
            ]
        });

        // Step 4: Write data to CSV file
        await csvWriter.writeRecords(flattenedData);
        console.log("CSV file generated successfully:", filepath);

        // Step 5: Send CSV file as response
        res.download(filepath, `${className}_data.csv`, (err) => {
            if (err) {
                console.error("File download error:", err);
            }
            // Delete the file after download completes
            fs.unlinkSync(filepath);
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).send("Internal server error");
    }
});

// Start the Express server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
