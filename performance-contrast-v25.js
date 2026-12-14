(function(){
  const style=document.createElement('style');
  style.textContent=`
    body[data-experience="performance"] #resultStep #maintenanceResult,
    body[data-experience="performance"] #resultStep #targetResult,
    body[data-experience="performance"] #resultStep #proteinResult{
      color:#ffffff!important;
      font-weight:950!important;
      text-shadow:none;
    }
    body[data-experience="performance"] #resultStep h1{
      color:#eef8ff!important;
    }
    body[data-experience="performance"] #resultStep .score{
      background:#0b1420!important;
      border:1px solid rgba(140,203,255,.2);
    }
    body[data-experience="performance"] .v17-cal-ring .v17-ring-copy b,
    body[data-experience="performance"] .ring #nCalories{
      color:#ffffff!important;
      font-weight:950!important;
      text-shadow:none;
    }
    body[data-experience="performance"] .v17-cal-ring .v17-ring-copy span,
    body[data-experience="performance"] .ring #nutritionTarget{
      color:#d7e8f7!important;
      font-weight:800!important;
    }
  `;
  document.head.append(style);
})();
