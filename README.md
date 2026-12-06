# 🚀 REAL-TIME QUEUE PREDICTION SYSTEM

### AI-Based Smart Queue Management and Waiting Time Prediction

![Project](https://img.shields.io/badge/Project-Queue%20Prediction-blue)
![Python](https://img.shields.io/badge/Python-Backend-yellow)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-Random%20Forest-green)
![Status](https://img.shields.io/badge/Status-Development-orange)

---

## 📌 1. Introduction

The **Real-Time Queue Prediction System** is an intelligent queue management application designed to reduce waiting time and improve the overall service experience. Long queues are a common problem in hospitals, banks, airports, retail stores, government offices, and other public service centres.

People often spend a significant amount of time waiting for services without knowing their queue position or expected waiting time. Traditional queue management systems mainly depend on manual monitoring and physical tokens, which can become inefficient when customer numbers increase.

To overcome these problems, this project introduces a smart queue management solution that uses Machine Learning to estimate customer waiting times.

The system analyses different queue-related parameters, such as queue length, number of active service counters, average service time, customer arrival rate, and hour of the day.

Using the Random Forest Regression algorithm, the system generates estimated waiting times and displays useful queue information through a user-friendly web interface.

The main objective is to make queue management smarter, faster, more transparent, and more convenient.

---

## 🎯 2. Objectives of the Project

The major objectives of the Real-Time Queue Prediction System are:

- To reduce unnecessary waiting time for customers.
- To predict approximate waiting times using Machine Learning.
- To provide digital token generation facilities.
- To display current queue information.
- To help users understand their queue position.
- To provide an estimated arrival time.
- To support administrators in monitoring queue conditions.
- To improve service efficiency in different organizations.
- To provide a simple and user-friendly interface.
- To reduce overcrowding in public service centres.

---

## ⭐ 3. Key Features

### 3.1 Smart Waiting Time Prediction

The system uses the Random Forest Regression algorithm to estimate the waiting time based on different queue parameters.

### 3.2 Digital Token Generation

Users can generate digital tokens without depending completely on traditional physical token systems.

Token information can include:

- Token number.
- Current serving token.
- Number of people ahead.
- Estimated waiting time.
- Recommended arrival time.

### 3.3 QR Code Generation

The system supports QR code generation for digital tokens, making token information easier to access.

### 3.4 Live Queue Monitoring

The application provides a queue monitoring interface to display queue-related information and help administrators understand current queue conditions.

### 3.5 User Dashboard

Users can view their token information, queue position, and estimated waiting time through the dashboard.

### 3.6 Admin Dashboard

The administrator interface helps monitor queue details and view useful statistics.

### 3.7 Camera Interface

The project includes a camera-feed interface for webcam streaming. A bounding-box overlay is generated programmatically to demonstrate the camera monitoring interface.

Note: A trained person-detection model is not included in the current implementation.

### 3.8 Analytics and Visualization

The application provides dashboard information and visualizations to help understand queue conditions.

---

## 🛠️ 4. Technologies Used

The project uses modern web development and Machine Learning technologies.

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript | User interactions |
| HTML5 | Webpage structure |
| CSS3 | Interface styling |
| Python | Backend programming |
| Flask | Backend framework |
| Scikit-learn | Machine Learning |
| Random Forest Regressor | Waiting time prediction |
| Pandas | Data processing |
| NumPy | Numerical operations |
| MySQL | Database schema |
| Visual Studio Code | Development environment |
| Git & GitHub | Version control |

---

## 🧠 5. Machine Learning Implementation

The project uses **Random Forest Regression**, a supervised Machine Learning algorithm.

Random Forest Regression combines multiple decision trees to produce a numerical prediction.

In this project, the algorithm predicts the expected customer waiting time based on queue-related information.

### Input Parameters

The model considers the following features:

1. Queue Length – Total number of people waiting.
2. Active Counters – Number of counters currently providing services.
3. Average Service Time – Average time required to serve one customer.
4. Customer Arrival Rate – Number of customers arriving during a given period.
5. Hour of the Day – Time-related information used for prediction.

### Model Configuration

- Algorithm: Random Forest Regression.
- Training Samples: 1,500 synthetic samples.
- Number of Decision Trees: 100.
- Library: Scikit-learn.

### Prediction Process

1. Collect queue-related information.
2. Prepare the dataset.
3. Select the required input features.
4. Train the Random Forest Regressor.
5. Provide queue information to the model.
6. Generate the estimated waiting time.
7. Display the prediction through the application.

---

## 🏗️ 6. System Architecture

The system follows a frontend, backend, and Machine Learning architecture.

### Frontend Layer

The frontend is developed using React, JavaScript, HTML, and CSS.

It provides the interface for users and administrators to interact with the application.

### Backend Layer

Python Flask is used to develop backend services.

The backend receives queue information from the frontend, processes prediction requests, communicates with the Machine Learning model, and returns prediction results.

### Machine Learning Layer

The Random Forest Regression model analyses queue-related parameters and generates estimated waiting times.

### Database Layer

A MySQL database schema is included for organizing queue-related information. Database integration with the current Flask API is a planned enhancement.

### Overall Workflow

User → Frontend → Flask Backend → Machine Learning Model → Prediction Result → Dashboard

---

## ⚙️ 7. How the System Works

The application follows these steps:

**Step 1: User Access**

The user opens the Real-Time Queue Prediction System through a web browser.

**Step 2: Queue Information**

The user provides the required queue-related information or accesses available queue information.

**Step 3: Data Processing**

The frontend sends the information to the Python Flask backend.

**Step 4: Machine Learning Processing**

The backend communicates with the Random Forest Regression model.

**Step 5: Waiting Time Prediction**

The Machine Learning model analyses the input parameters and estimates the expected waiting time.

**Step 6: Result Generation**

The backend returns the prediction result to the frontend.

**Step 7: Dashboard Display**

The user can view the estimated waiting time and available queue information.

---

## 💻 8. System Requirements

### Hardware Requirements

| Component | Minimum Requirement |
|---|---|
| Processor | Intel i3 / AMD Ryzen 3 |
| RAM | 4 GB |
| Storage | 250 MB free space |
| Display | 1366 × 768 |
| Internet | Required for online features |

### Recommended Requirements

- Intel i5 / AMD Ryzen 5 or higher.
- 8 GB RAM or more.
- 500 MB free storage or more.
- Stable internet connection.

### Software Requirements

- Windows, Linux, or macOS.
- Python.
- Node.js and npm.
- Visual Studio Code.
- Modern web browser.
- Git.

---

## 🚀 9. Installation and Setup

Follow these instructions to set up the project locally.

### Step 1: Clone the Repository

Open your terminal and execute:

```bash
git clone https://github.com/m24kd1a0733/-QUEUE-PREDICTION-SYSTEM.git
```

### Step 2: Open the Project Folder

```bash
cd -QUEUE-PREDICTION-SYSTEM
```

### Step 3: Open the Frontend

Navigate to the frontend project directory.

```bash
cd queue-monitor-prototype
```

Install the required Node.js packages:

```bash
npm install
```

Start the frontend using the available project script:

```bash
npm start
```

If the project uses Vite, use:

```bash
npm run dev
```

### Step 4: Backend Setup

If the backend source code is included, open its directory in another terminal.

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the environment on Windows:

```bash
venv\Scripts\activate
```

Install the backend dependencies:

```bash
pip install flask numpy pandas scikit-learn
```

Run the Flask application using its main Python file:

```bash
python app.py
```

Note: The exact start commands depend on the scripts and filenames included in the project.

---

## 📊 10. Applications

The Real-Time Queue Prediction System can be useful in several service sectors.

### Hospitals

Patients can understand their approximate waiting time before receiving medical services.

### Banks

Customers can monitor queue conditions and plan their visits.

### Airports

Queue information can help passengers understand expected waiting periods at service counters.

### Retail Stores

Customers can access queue information at billing and customer service counters.

### Government Offices

Citizens can understand queue conditions and reduce unnecessary waiting.

### Farmer Service Centres

Farmers can receive better information about expected service waiting times.

---

## 🔍 11. Advantages

- Reduces uncertainty about waiting time.
- Improves customer experience.
- Supports digital token generation.
- Provides estimated waiting times.
- Helps administrators monitor queues.
- Supports multiple service sectors.
- Uses Machine Learning for prediction.
- Provides a user-friendly interface.
- Can be extended with additional features.

---

## ⚠️ 12. Current Limitations

The current implementation has some limitations:

1. The Machine Learning model uses synthetic training data.
2. Camera monitoring currently provides a camera-feed interface and programmatically generated bounding-box overlay.
3. A trained person-detection model is not included.
4. The MySQL database schema is available, but the Flask API is not currently connected to it.
5. Prediction accuracy depends on the quality of the training data and input parameters.

These limitations can be addressed through future development and integration.

---

## 🔮 13. Future Enhancements

The project can be improved by introducing additional technologies and functionalities.

### 1. Real-Time Person Detection

Integrate a trained computer vision model to identify and count people from camera feeds.

### 2. Mobile Application

Develop an Android and iOS application to allow users to access their queue information from anywhere.

### 3. Database Integration

Connect the Flask backend with MySQL to store user details, tokens, queue records, and historical information.

### 4. Advanced Machine Learning

Train the prediction model using real-world queue datasets to improve prediction performance.

### 5. Notification System

Send notifications to users when their token is approaching.

### 6. Multi-Counter Optimization

Improve counter allocation by analysing customer arrival rates and service requirements.

### 7. Advanced Analytics

Provide detailed reports, historical comparisons, and queue performance analysis.

### 8. IoT Integration

Integrate IoT devices and sensors for improved real-time queue monitoring.

---

## 👨‍💻 14. Project Information

**Project Name:** Real-Time Queue Prediction System

**Project Type:** Machine Learning and Web Application

**Domain:** Artificial Intelligence and Machine Learning

**Frontend:** React, JavaScript, HTML, CSS

**Backend:** Python Flask

**Machine Learning:** Random Forest Regression

**Database:** MySQL Schema

**Development Tool:** Visual Studio Code

**Version Control:** Git and GitHub

---

## 🤝 15. Contribution

Contributions and suggestions are welcome.

If you would like to improve this project:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

You can also report bugs and suggest new features through GitHub Issues.

---

## 📜 16. License

This project is developed for educational and academic purposes as part of a Tinkering Lab project.

A formal open-source license can be added to define permissions for reuse, modification, and distribution.

---

## ❤️ 17. Conclusion

The Real-Time Queue Prediction System is designed to improve traditional queue management through Machine Learning and web technologies.

By using Random Forest Regression, the application estimates customer waiting times based on different queue-related parameters. Digital tokens, QR codes, queue monitoring, dashboards, and analytics help improve the overall user experience.

The project demonstrates how Artificial Intelligence and modern web development technologies can be combined to solve real-world problems.

With further improvements such as real-time person detection, database integration, mobile notifications, and advanced Machine Learning models, this system has the potential to become a more efficient and intelligent queue management solution.

---

### ⭐ Developed as a Tinkering Lab Project

**Real-Time Queue Prediction System**

*Making Queue Management Smarter, Faster, and Easier.*

If you find this project useful, consider giving the repository a ⭐ Star on GitHub!

**GitHub Repository:**  
https://github.com/m24kd1a0733/-QUEUE-PREDICTION-SYSTEM
