// Pipeline de pruebas de Lugabiz (agente Windows).
// Requiere en el agente: Node, pnpm, Java 11+ y los plugins "HTML Publisher" y "JUnit".
pipeline {
  agent any
  options { timeout(time: 30, unit: 'MINUTES') }
  parameters {
    // Vacío = levanta la app local (build + preview). Con URL = prueba el sitio ya desplegado en Vercel.
    string(name: 'TARGET_URL', defaultValue: 'https://lugabiz.vercel.app', description: 'URL a probar (vacío = app local)')
  }
  environment {
    CI = '1'
    TARGET_URL = "${params.TARGET_URL}"
    // El .env no está en git: sin estas variables Supabase no inicia y la app queda en blanco.
    // Son valores de relleno, NO credenciales reales.
    VITE_SUPABASE_URL = 'https://placeholder.supabase.co'
    VITE_SUPABASE_ANON_KEY = 'placeholder-anon-key'
  }

  stages {
    stage('Instalar') {
      steps {
        bat 'node -v && pnpm -v && java -version'
        bat 'pnpm install --frozen-lockfile'
        bat 'pnpm exec playwright install chromium'
      }
    }
    stage('Unit tests') {
      // Si fallan, el build queda INESTABLE pero los escenarios Serenity igual corren.
      steps {
        catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') { bat 'pnpm test:report' }
      }
    }
    stage('Escenarios y caja negra (Serenity)') {
      steps { bat 'pnpm test:scenarios' }
    }
  }

  post {
    always {
      junit allowEmptyResults: true, testResults: 'target/site/unit/junit.xml'
      publishHTML(target: [
        reportDir: 'target/site/serenity',
        reportFiles: 'index.html',
        reportName: 'Serenity',
        keepAll: true,
        allowMissing: true,
        alwaysLinkToLastBuild: true
      ])
    }
  }
}
