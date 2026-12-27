FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY app/ ./
ENV ASPNETCORE_ENVIRONMENT=Production DataDirectory=/data
ENTRYPOINT ["dotnet", "Api.dll"]
