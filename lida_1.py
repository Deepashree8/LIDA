from flask import Flask, render_template, request,jsonify
import base64
import lida
from lida import Manager, TextGenerationConfig, llm
import io 
import os

import traceback
import matplotlib 
matplotlib.use('Agg')

import matplotlib.pyplot as plt


# Define the directory to save charts
CHARTS_DIR = "static/charts"
os.makedirs(CHARTS_DIR, exist_ok=True)  # Ensure the directory exists

app = Flask(__name__)


lida = Manager(text_gen=llm("openai", api_key=""))


textgen_config = TextGenerationConfig(n=1, temperature=0.5, model="gpt-3.5-turbo", use_cache=True)

@app.route('/charts')
def charts():
    goal = request.args.get('goal')
    goal_type=request.args.get('type')
    is_user_query=request.args.get('isUserQuery','false').lower()=='true'
    if not goal or not goal_type:
        return jsonify({"error": "Goal or type not provided"}), 400
    
    try:
        if goal_type == "attendance":
           file_path = r"C:\Users\Dharani\OneDrive\Documents\Desktop\LIDASTREAMLIT\IP_lab\collec1_data (1).csv"
        elif goal_type == "fees":
           file_path = r"C:\Users\Dharani\OneDrive\Documents\Desktop\LIDASTREAMLIT\IP_lab\student_fee_details_final.csv"
        else:
            return jsonify({"error": "Invalid type"}), 400
        
        summary = lida.summarize(file_path, summary_method="default")
        if not summary:
            return jsonify({"error": "Failed to generate summary"}), 500

        charts = lida.visualize(summary=summary, goal=goal, library="matplotlib")
        if not charts:
            return jsonify({"error": "No visualization generated"}), 500

        img_base64 = charts[0].raster
    
        # Return Base64 encoded image to frontend
        return jsonify({"chart": img_base64, "goal": goal,"type":goal_type,"userQuery":is_user_query})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

        
        

@app.route('/goals')
def attendence():

    summary = lida.summarize(r"C:\Users\Dharani\OneDrive\Documents\Desktop\LIDASTREAMLIT\IP_lab\collec1_data (1).csv", summary_method="default", textgen_config=textgen_config)
    print(summary)
    goals_attendance = lida.goals(summary, n=5, textgen_config=textgen_config)
    print(goals_attendance)
  
    return render_template('dashboard.html', goals_attendance=goals_attendance,goals_fees=None)

@app.route('/fees')
def feesdetails():

    summary = lida.summarize(r"C:\Users\Dharani\OneDrive\Documents\Desktop\LIDASTREAMLIT\IP_lab\student_fee_details_final.csv", summary_method="default", textgen_config=textgen_config)
    print(summary)
    goals_fees = lida.goals(summary, n=6, textgen_config=textgen_config)
    print(goals_fees)
  
    return render_template('dashboard.html', goals_fees=goals_fees,goals_attendance=None)


@app.route('/home')
def home():
    return render_template('dashboard.html')

@app.route('/test')
def test():
    return "Test page is working!"

if __name__ == '__main__':
    app.run(debug=True, port=5000)
