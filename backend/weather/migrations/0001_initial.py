from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True
    dependencies = [("routing", "0001_initial")]

    operations = [
        migrations.CreateModel(
            name="WeatherCheckpoint",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("route_id", models.CharField(max_length=64)),
                ("latitude", models.FloatField()),
                ("longitude", models.FloatField()),
                ("distance_miles", models.FloatField()),
                ("estimated_arrival_time", models.DateTimeField()),
                ("forecast_timestamp", models.DateTimeField(blank=True, null=True)),
                ("wind_mph", models.FloatField(null=True)),
                ("rain_in_per_hour", models.FloatField(null=True)),
                ("snow_in_per_hour", models.FloatField(null=True)),
                ("temperature_f", models.FloatField(null=True)),
                ("risk", models.CharField(max_length=16)),
                ("forecast_available", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("route_calculation", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="weather_checkpoints", to="routing.routecalculation")),
            ],
        ),
    ]
